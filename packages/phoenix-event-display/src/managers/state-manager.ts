import { EventDisplay } from '../event-display';
import { Camera } from 'three';
import { PhoenixMenuNode } from './ui-manager/phoenix-menu/phoenix-menu-node';
import { loadFile, saveFile } from '../helpers/file';
import { ActiveVariable } from '../helpers/active-variable';
import { Cut, CutJSON } from '../lib/models/cut.model';

/** Map of collection name to array of serialized cuts, for JSON persistence. */
export interface CutStateJSON {
  [collectionName: string]: CutJSON[];
}
/**
 * A singleton manager for managing the scene's state.
 */
export class StateManager {
  /** Instance of the state manager. */
  private static instance: StateManager;
  /** Root node of the phoenix menu. */
  phoenixMenuRoot: PhoenixMenuNode;
  /** Whether the clipping is enabled or not. */
  clippingEnabled = new ActiveVariable(false);
  /** Starting angle of the clipping. */
  startClippingAngle = new ActiveVariable(0);
  /** Opening angle of the clipping. */
  openingClippingAngle = new ActiveVariable(0);
  /** The active camera. */
  activeCamera: Camera;
  /** The event display. */
  eventDisplay: EventDisplay;
  /** Current loaded event's metadata. */
  eventMetadata: { runNumber: string; eventNumber: string } = {
    runNumber: '000',
    eventNumber: '000',
  };
  /** Bounded stack of serialized snapshots for undo. */
  private undoStack: string[] = [];
  /** Bounded stack of serialized snapshots for redo. */
  private redoStack: string[] = [];
  /** Maximum number of snapshots kept in each history stack. */
  private readonly maxHistorySize = 50;
  /** True while restoring a snapshot via undo/redo to avoid re-recording. */
  private isRestoring = false;

  /**
   * Create the state manager.
   * @returns The state manager instance.
   */
  constructor() {
    if (StateManager.instance === undefined) {
      StateManager.instance = this;
    }
    return StateManager.instance;
  }

  /**
   * Get the instance of state manager.
   * @returns The state manager instance.
   */
  static getInstance(): StateManager {
    return StateManager.instance;
  }

  /**
   * Set the root node of Phoenix menu.
   * @param phoenixMenuRoot Phoenix menu root node.
   */
  setPhoenixMenuRoot(phoenixMenuRoot: PhoenixMenuNode) {
    this.phoenixMenuRoot = phoenixMenuRoot;

    if (this.phoenixMenuRoot) {
      // Add save and load config buttons to the root node
      this.phoenixMenuRoot
        .addConfig({
          type: 'button',
          label: 'Save state',
          onClick: () => {
            this.saveStateAsJSON();
          },
        })
        .addConfig({
          type: 'button',
          label: 'Load state',
          onClick: () => {
            loadFile((data) => {
              // The file comes from the user, so it may not be valid JSON.
              // Report the problem instead of throwing out of the callback.
              let state: any;
              try {
                state = JSON.parse(data);
              } catch (error) {
                console.error(
                  'Could not parse state file - invalid JSON.',
                  error,
                );
                return;
              }
              this.loadStateFromJSON(state);
            });
          },
        })
        .addConfig({
          type: 'button',
          label: 'Undo',
          onClick: () => {
            this.undo();
          },
        })
        .addConfig({
          type: 'button',
          label: 'Redo',
          onClick: () => {
            this.redo();
          },
        });
    }
  }

  /**
   * Get the current state of the event display as a JSON object.
   * Now includes active cut state so Save State preserves filters.
   * @returns The state object with menu, camera, clipping, and cut data.
   */
  getStateAsJSON(): { [key: string]: any } {
    const controlsManager = this.eventDisplay
      ?.getThreeManager()
      ?.getControlsManager();
    const controls = controlsManager?.getMainControls();

    return {
      phoenixMenu: this.phoenixMenuRoot?.getNodeState(),
      eventDisplay: {
        cameraPosition: this.activeCamera?.position.toArray(),
        cameraTarget: controls?.target?.toArray(),
        // The position alone does not tell the zoom of the orthographic view
        visibleHeight: controlsManager?.getVisibleHeight?.(),
        startClippingAngle: this.clippingEnabled.value
          ? this.startClippingAngle.value
          : null,
        openingClippingAngle: this.clippingEnabled.value
          ? this.openingClippingAngle.value
          : null,
      },
      cuts: this.getActiveCutsAsJSON(),
    };
  }

  /**
   * Serialize active cuts from PhoenixMenuUI into a plain JSON-safe object.
   * Only collections with at least one active cut bound are included.
   * Returns an empty object if no cuts are active or UI is unavailable.
   */
  private getActiveCutsAsJSON(): CutStateJSON {
    const phoenixMenuUI = this.eventDisplay
      ?.getUIManager()
      ?.getPhoenixMenuUI?.();

    if (!phoenixMenuUI) {
      return {};
    }

    const registry = phoenixMenuUI.getCollectionCuts(); // This returns object { [name: string]: Cut[] }
    const result: CutStateJSON = {};

    Object.entries(registry).forEach(([collectionName, cuts]) => {
      const activeCuts = cuts.filter(
        (cut) => cut.minCutActive || cut.maxCutActive,
      );
      if (activeCuts.length > 0) {
        result[collectionName] = activeCuts.map((cut) => cut.toJSON());
      }
    });

    return result;
  }
  /**
   * Save the state of the event display as JSON.
   */
  saveStateAsJSON() {
    const state = this.getStateAsJSON();

    saveFile(
      JSON.stringify(state),
      `run${this.eventMetadata.runNumber}_evt${this.eventMetadata.eventNumber}.json`,
    );
  }

  /**
   * Load the state from JSON.
   * @param json JSON for state.
   */
  loadStateFromJSON(json: string | { [key: string]: any }) {
    const jsonData: { [key: string]: any } =
      typeof json === 'string' ? JSON.parse(json) : json;

    if (jsonData['phoenixMenu'] && this.phoenixMenuRoot) {
      console.log('StateManager: Processing phoenixMenu configuration');
      this.phoenixMenuRoot.loadStateFromJSON(jsonData['phoenixMenu']);
      this.phoenixMenuRoot.configActive = false;
    }

    if (jsonData['eventDisplay']) {
      console.log('StateManager: Processing eventDisplay configuration');
      if (jsonData['eventDisplay']?.['cameraPosition']) {
        this.activeCamera.position.fromArray(
          jsonData['eventDisplay']['cameraPosition'],
        );
      }

      if (jsonData['eventDisplay']?.['cameraTarget']) {
        const controls = this.eventDisplay
          ?.getThreeManager()
          ?.getControlsManager()
          ?.getMainControls();
        if (controls) {
          controls.target.fromArray(jsonData['eventDisplay']['cameraTarget']);
          controls.update();
        }
      }

      // States saved by older versions of Phoenix do not have it
      if (jsonData['eventDisplay']?.['visibleHeight']) {
        this.eventDisplay
          ?.getThreeManager()
          ?.getControlsManager()
          ?.setVisibleHeight?.(jsonData['eventDisplay']['visibleHeight']);
      }

      const startAngle = jsonData['eventDisplay']?.['startClippingAngle'];
      const openingAngle = jsonData['eventDisplay']?.['openingClippingAngle'];

      if (startAngle != null || openingAngle != null) {
        this.setClippingEnabled(true);
        this.eventDisplay.getUIManager().setClipping(true);

        if (startAngle != null) {
          this.eventDisplay
            .getUIManager()
            .rotateStartAngleClipping(
              jsonData['eventDisplay']['startClippingAngle'],
            );
        }
        if (openingAngle != null) {
          this.eventDisplay
            .getUIManager()
            .rotateOpeningAngleClipping(
              jsonData['eventDisplay']['openingClippingAngle'],
            );
        }
      } else if (startAngle === null || openingAngle === null) {
        // getStateAsJSON() writes null angles when clipping is off. A state
        // without the angles at all (undefined) leaves clipping as it is.
        this.setClippingEnabled(false);
        this.eventDisplay.getUIManager().setClipping(false);
      }
    }
    // Restore cut state if present in the saved JSON
    if (jsonData['cuts']) {
      this.restoreCutsFromJSON(
        jsonData['cuts'] as CutStateJSON,
        Boolean(jsonData['phoenixMenu'] && this.phoenixMenuRoot),
      );
    }
  }
  /**
   * Deserialize cut state from a saved JSON file, register the cuts back
   * into PhoenixMenuUI, and re-apply them to the currently loaded event.
   * Cuts already registered for this event keep their fitted bounds, as the
   * saved bounds belong to the event the state was saved on; only handles the
   * user moved are restored.
   * @param cutsJSON The cuts section of a loaded state JSON file.
   * @param menuRestored Whether the menu state was applied first, which
   * restores moved handles even in states written before bounds were persisted.
   */
  private restoreCutsFromJSON(
    cutsJSON: CutStateJSON,
    menuRestored: boolean = false,
  ): void {
    const phoenixMenuUI = this.eventDisplay
      ?.getUIManager()
      ?.getPhoenixMenuUI?.();

    if (!phoenixMenuUI) {
      console.warn(
        'StateManager: Cannot restore cuts — PhoenixMenuUI not available.',
      );
      return;
    }

    const currentCuts = phoenixMenuUI.getCollectionCuts?.() ?? {};

    for (const [collectionName, cutJSONArray] of Object.entries(cutsJSON)) {
      if (Array.isArray(cutJSONArray) && cutJSONArray.length > 0) {
        const collectionCuts = currentCuts[collectionName] ?? [];
        const cuts = cutJSONArray.map((cutJSON) => {
          const currentCut = collectionCuts.find(
            (cut) => cut.field === cutJSON.field,
          );
          if (!currentCut) {
            return Cut.fromJSON(cutJSON);
          }
          currentCut.applySavedState(cutJSON, !menuRestored);
          return currentCut;
        });
        // Only active cuts are saved, so a cut missing from the state was off.
        // Keep it registered, or the next save would no longer include it.
        for (const cut of collectionCuts) {
          if (cuts.includes(cut)) {
            continue;
          }
          cut.enableMinCut(false);
          cut.enableMaxCut(false);
          if (cut.configRangeSlider) {
            cut.configRangeSlider.enableMin = false;
            cut.configRangeSlider.enableMax = false;
          }
        }
        phoenixMenuUI.setCollectionCuts(collectionName, [
          ...new Set([...collectionCuts, ...cuts]),
        ]);
      }
    }

    phoenixMenuUI.reapplyCollectionCuts();
  }

  /**
   * Set the state of clipping.
   * @param clipping Whether the clipping is enabled or not.
   */
  setClippingEnabled(clipping: boolean) {
    this.clippingEnabled.update(clipping);
  }

  /**
   * Set the start clipping angle of clipping.
   * @param angle Angle for clipping.
   */
  setStartClippingAngle(angle: number) {
    this.startClippingAngle.update(angle);
  }

  /**
   * Get the start clipping angle of clipping.
   * @returns The starting angle of clipping.
   */
  getStartClippingAngle(): number {
    return this.startClippingAngle.value ?? 0.0;
  }

  /**
   * Set the opening angle of clipping.
   * @param angle Angle for clipping.
   */
  setOpeningClippingAngle(angle: number) {
    this.openingClippingAngle.update(angle);
  }

  /**
   * Get the opening angle of clipping.
   * @returns The opening angle of clipping.
   */
  getOpeningClippingAngle(): number {
    return this.openingClippingAngle.value ?? 0.0;
  }

  /**
   * Set the scene camera for state.
   * @param camera The camera.
   */
  setCamera(camera: Camera) {
    this.activeCamera = camera;
  }

  /**
   * Set the event display.
   * @param eventDisplay The event display.
   */
  setEventDisplay(eventDisplay: EventDisplay) {
    this.eventDisplay = eventDisplay;
  }

  /**
   * Capture the current state snapshot onto the undo stack.
   * Consecutive identical snapshots are ignored and redo history is cleared.
   */
  public recordSnapshot(): void {
    if (this.isRestoring) {
      return;
    }
    const snapshot = JSON.stringify(this.getStateAsJSON());
    if (this.undoStack[this.undoStack.length - 1] === snapshot) {
      return;
    }
    this.undoStack.push(snapshot);
    if (this.undoStack.length > this.maxHistorySize) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  /** Whether there is a previous snapshot available to undo. */
  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  /** Whether there is a snapshot available to redo. */
  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  /**
   * Restore the most recent snapshot from the undo stack.
   * @returns True if a snapshot was restored.
   */
  public undo(): boolean {
    const previous = this.undoStack.pop();
    if (previous === undefined) {
      return false;
    }
    this.redoStack.push(JSON.stringify(this.getStateAsJSON()));
    this.isRestoring = true;
    try {
      this.loadStateFromJSON(previous);
    } finally {
      this.isRestoring = false;
    }
    return true;
  }

  /**
   * Re-apply the most recently undone snapshot from the redo stack.
   * @returns True if a snapshot was restored.
   */
  public redo(): boolean {
    const next = this.redoStack.pop();
    if (next === undefined) {
      return false;
    }
    this.undoStack.push(JSON.stringify(this.getStateAsJSON()));
    this.isRestoring = true;
    try {
      this.loadStateFromJSON(next);
    } finally {
      this.isRestoring = false;
    }
    return true;
  }

  /** Clear both undo and redo history stacks. */
  public clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  /**
   * Reset state manager for view transitions. Clears stale references.
   */
  resetForViewTransition() {
    this.phoenixMenuRoot = undefined;
    this.activeCamera = undefined;
    this.clippingEnabled = new ActiveVariable(false);
    this.startClippingAngle = new ActiveVariable(0);
    this.openingClippingAngle = new ActiveVariable(0);
    this.eventMetadata = { runNumber: '000', eventNumber: '000' };
    this.clearHistory();
  }
}
