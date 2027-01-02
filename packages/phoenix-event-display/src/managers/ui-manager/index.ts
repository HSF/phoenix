import Stats from 'three/examples/jsm/libs/stats.module.js';
import { Box3, Color, Object3D, Vector3 } from 'three';
import { ThreeManager } from '../three-manager/index';
import type { Configuration } from '../../lib/types/configuration';
import {
  PresetView,
  ClippingSetting,
} from '../../lib/models/preset-view.model';
import { Cut } from '../../lib/models/cut.model';
import { SceneManager } from '../three-manager/scene-manager';
import { StateManager } from '../../managers/state-manager';
import { loadFile, saveFile } from '../../helpers/file';
import { isEditableTarget } from '../../helpers/keyboard';
import { findCollection } from '../../helpers/event-data-collection';
import { DatGUIMenuUI } from './dat-gui-ui';
import { PhoenixMenuUI } from './phoenix-menu/phoenix-menu-ui';
import {
  getFromLocalStorage,
  setToLocalStorage,
} from '../../helpers/browser-storage';
import { type PhoenixUI } from './phoenix-ui';
import { ColorByOptionKeys } from './color-options';
import { type AnimationPreset } from '../../managers/three-manager/animations-manager';

/** If animation presets not passed in configuration, we will use this. */
const defaultAnimationPresets: AnimationPreset[] = [
  {
    name: 'Cavern to ID',
    positions: [
      {
        position: [66388.95051168812, 5264.228603228927, -46910.7848593543],
        duration: 1000,
      },
      {
        position: [12834.18729094943, 677.7571205763458, 135.68755273443463],
        duration: 2000,
      },
      {
        position: [312.02688693297375, 25.884223757326, 270.10019006776236],
        duration: 3500,
      },
      {
        position: [263.3640855132258, 19.874838262525053, -318.16541790248885],
        duration: 3000,
      },
      {
        position: [5534.140362338047, 234.03507981484574, -2933.619479808285],
        duration: 2000,
      },
      {
        position: [2681.277288705242, 646.5795158318147, 5628.5248735111745],
        duration: 1000,
      },
      {
        position: [-6062.586283740076, 790.5876682946184, 1381.1675900848818],
        duration: 1000,
      },
      {
        position: [-1766.7693725879053, 1007.1048030984678, -5928.901341784575],
        duration: 1000,
      },
      {
        position: [12814.982506255355, 2516.987185037266, -22891.902734328327],
        duration: 1000,
      },
    ],
    animateEventAfterInterval: 5000,
    collisionDuration: 6000,
  },
];

/**
 * Manager for UI related operations including the dat.GUI menu, stats-js and theme settings.
 */
export class UIManager {
  // Functions ending in PM are for Phoenix Menu

  /** The dat.GUI menu UI. A wrapper for dat.GUI menu to perform UI related operations. */
  private uiMenus: PhoenixUI<unknown>[] = [];
  /** Stats object from stats-js. */
  private stats: any;
  /** If the geometry folder is added or not */
  private geomFolderAdded: boolean = false;
  /** If the labels folder is added or not */
  private labelsFolderAdded: boolean = false;
  /** Configuration options for preset views and event data loader. */
  private configuration: Configuration;
  /** If dark theme is enabled or disabled. */
  private darkTheme: boolean;

  /** State manager for managing the event display's state. */
  private stateManager: StateManager;
  /** Stored keydown handler for cleanup. */
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  /** Callback fired on UI state / visibility / cut changes. */
  public onStateChange?: () => void;

  /**
   * Constructor for the UI manager.
   * @param three Three manager to perform three.js related operations.
   */
  constructor(private three: ThreeManager) {}

  /**
   * Show/load the UI including stats, the dat.GUI menu and theme.
   * @param configuration Configuration options for preset views and event data loader.
   */
  public init(configuration: Configuration) {
    // Clear the existing UI
    this.clearUI();
    // Set the configuration
    this.configuration = configuration;
    // Shows a panel on screen with information about the performance (fps).
    this.showStats(configuration.elementId);

    // UI Menus
    this.uiMenus = [];
    if (configuration.enableDatGUIMenu) {
      const datGui = new DatGUIMenuUI(configuration.elementId, this.three);
      datGui.onStateChange = () => this.onStateChange?.();
      this.uiMenus.push(datGui);
    }
    if (configuration.phoenixMenuRoot) {
      const phoenixMenu = new PhoenixMenuUI(
        configuration.phoenixMenuRoot,
        this.three,
      );
      phoenixMenu.onStateChange = () => this.onStateChange?.();
      this.uiMenus.push(phoenixMenu);
    }
    if (!configuration.forceColourTheme) {
      // Detect UI color scheme
      this.detectColorScheme();
    } else {
      this.setDarkTheme(
        configuration.forceColourTheme.toLocaleLowerCase() == 'dark',
      );
    }
    // State manager
    this.stateManager = new StateManager();
    if (configuration.phoenixMenuRoot) {
      this.stateManager.setPhoenixMenuRoot(configuration.phoenixMenuRoot);
    }
  }

  /**
   * Show stats including FPS, milliseconds to render a frame, allocated memory etc.
   * @param elementId ID of the wrapper element.
   */
  private showStats(elementId: string = 'eventDisplay') {
    this.stats = new Stats();
    this.stats.showPanel(0);
    this.stats.dom.className = 'ui-element';
    this.stats.dom.id = 'statsElement';
    this.stats.domElement.style.cssText =
      'position: absolute; left: 0px; cursor: pointer; opacity: 0.9; z-index: 10; bottom: 0px;';
    let canvas = document.getElementById(elementId);
    if (canvas == null) {
      canvas = document.body;
    }
    canvas.appendChild(this.stats.dom);
  }

  /**
   * Update the UI by updating stats for each frame.
   */
  public updateUI() {
    this.stats.update();
  }

  /**
   * Clear the UI by removing the dat.GUI and phoenix menu(s).
   */
  public clearUI() {
    this.uiMenus.forEach((menu) => menu.clear());

    this.geomFolderAdded = false;
    this.labelsFolderAdded = false;
  }

  /**
   * Add geometry (detector geometry) folder to the dat.GUI and Phoenix menu.
   */
  public addGeomFolder() {
    this.geomFolderAdded = true;
    this.uiMenus.forEach((menu) => menu.addGeometryFolder());
  }

  /**
   * Add geometry to the menus geometry folder and set up its configurable options.
   * @param object Object to add to the UI menu.
   * @param menuSubfolder Subfolder in the menu to add the geometry to. Example `Folder > Subfolder`.
   */
  public addGeometry(object: Object3D, menuSubfolder?: string) {
    if (!this.geomFolderAdded) {
      this.addGeomFolder();
    }

    this.uiMenus.forEach((menu) => menu.addGeometry(object, menuSubfolder));
  }

  /**
   * Functions for event data toggles like show/hide and depthTest.
   */
  public addEventDataFolder() {
    this.uiMenus.forEach((menu) => menu.addEventDataFolder());
  }

  /**
   * Add folder for event data type like tracks or hits to the dat.GUI and Phoenix menu.
   * @param typeName Name of the type of event data.
   * @returns dat.GUI and Phoenix menu's folder for event data type.
   */
  public addEventDataTypeFolder(typeName: string): void {
    this.uiMenus.forEach((menu) => menu.addEventDataTypeFolder(typeName));
  }

  /**
   * Add collection folder and its configurable options to the event data type (tracks, hits etc.) folder.
   * @param eventDataType Name of the event data type.
   * @param collectionName Name of the collection to be added in the type of event data (tracks, hits etc.).
   * @param cuts Cuts to the collection of event data that are to be made configurable to filter event data.
   * @param collectionColor initial color of the collection.
   * @param colorByOptions Options to color the collection by. If not provided, defaults based on the event data type are used.
   */
  public addCollection(
    eventDataType: string,
    collectionName: string,
    cuts?: Cut[],
    collectionColor?: Color,
    colorByOptions?: ColorByOptionKeys[],
  ) {
    this.fitCutsToCollection(collectionName, cuts);

    this.uiMenus.forEach((menu) =>
      menu.addCollection(
        eventDataType,
        collectionName,
        cuts,
        collectionColor,
        colorByOptions,
      ),
    );
  }

  /**
   * Widen the cuts of a collection to the values they are applied to.
   *
   * A cut range is the range of values the cut lets through, and a collection's
   * values are what it is applied to - so a range which does not cover them
   * hides objects the user never asked to cut, as soon as any cut on the
   * collection is applied, and the slider cannot reach them to bring them back.
   * The configured range is only ever widened, never narrowed, so a range which
   * already covers the collection is left as it is.
   * @param collectionName Name of the collection the cuts belong to.
   * @param cuts Cuts to the collection.
   */
  private fitCutsToCollection(collectionName: string, cuts?: Cut[]) {
    if (!cuts?.length) {
      return;
    }

    const collection = findCollection(
      this.three
        .getSceneManager()
        ?.getScene()
        ?.getObjectByName(SceneManager.EVENT_DATA_ID),
      collectionName,
    );
    if (!collection) {
      return;
    }

    for (const cut of cuts) {
      cut.includeValues(this.getCollectionValues(collection, cut.field));
    }
  }

  /**
   * Get the values a cut field takes in a collection.
   * @param collection Group containing the collection's objects.
   * @param field Name of the event data attribute the cut filters on.
   * @returns The values of the field, skipping objects which do not have it.
   */
  private getCollectionValues(collection: Object3D, field: string): number[] {
    const values: number[] = [];

    for (const object of collection.children) {
      // Calorimeter cells are drawn as one instanced mesh, whose per-cell
      // parameters are kept in userData rather than on a child each.
      const instances = object.userData?._instanceData as
        | { [key: string]: any }[]
        | undefined;
      if (Array.isArray(instances)) {
        for (const instance of instances) {
          values.push(instance?.[field]);
        }
        continue;
      }

      values.push(object.userData?.[field]);
    }

    return values;
  }

  /**
   * Add labels folder to dat.GUI and Phoenix menu.
   */
  public addLabelsFolder() {
    const sceneManager = this.three.getSceneManager();
    this.labelsFolderAdded = true;

    // Common functions for Phoenix and dat.GUI menus
    const onToggle = (toggleValue: boolean) => {
      sceneManager.objectVisibility(
        sceneManager.getObjectByName(SceneManager.LABELS_ID),
        toggleValue,
      );
    };
    const onSizeChange = (scale: number) => {
      const labels = sceneManager.getObjectByName(SceneManager.LABELS_ID);
      sceneManager.scaleObject(labels, scale);
    };
    const onColorChange = (value: any) => {
      const labels = sceneManager.getObjectByName(SceneManager.LABELS_ID);
      sceneManager.changeObjectColor(labels, value);
    };
    const onSaveLabels = () => {
      const labelsObject =
        this.configuration?.eventDataLoader?.getLabelsObject();
      if (labelsObject) {
        saveFile(JSON.stringify(labelsObject), 'phoenix-labels.json');
      }
    };
    const onLoadLabels = () => {
      this.loadLabelsFile();
    };

    this.uiMenus.forEach((menu) =>
      menu.addLabelsFolder({
        onToggle,
        onSizeChange,
        onColorChange,
        onSaveLabels,
        onLoadLabels,
      }),
    );
  }

  /**
   * Add configuration UI for label.
   * @param labelId Unique ID of the label.
   */
  public addLabel(labelId: string) {
    if (!this.labelsFolderAdded) {
      this.addLabelsFolder();
    }

    this.uiMenus.forEach((menu) =>
      menu?.addLabel(labelId, () => this.removeLabel(labelId)),
    );
  }

  /**
   * Remove label from UI, scene and event data loader if it exists.
   * @param labelId A unique label ID string.
   * @param removeFolders Whether to remove label folders from dat.GUI and Phoenix menu.
   */
  public removeLabel(labelId: string, removeFolders?: boolean) {
    this.three.getSceneManager().removeLabel(labelId);
    const objectKeys = labelId.split(' > ');
    // labelsObject[EventDataType][Collection][Index]
    const labelsObject = this.configuration.eventDataLoader?.getLabelsObject();
    delete labelsObject?.[objectKeys[0]]?.[objectKeys[1]]?.[objectKeys[2]];

    if (removeFolders) {
      this.uiMenus.forEach((menu) => menu.removeLabel(labelId));
    }
  }

  /**
   * Sets the visibility of a geometry in the scene.
   * @param name Name of the geometry in the scene
   * @param visible Value for the visibility of the object
   */
  public geometryVisibility(name: string, visible: boolean) {
    const sceneManager = this.three.getSceneManager();
    sceneManager.objectVisibility(sceneManager.getObjectByName(name), visible);
  }

  /**
   * Rotate the starting angle of clipping on detector geometry.
   * @param angle Angle of rotation of the clipping.
   */
  public rotateStartAngleClipping(angle: number) {
    const openingAngle = this.stateManager.getOpeningClippingAngle();
    this.three.setClippingAngle(angle, openingAngle);
    this.stateManager.setStartClippingAngle(angle);
  }

  /**
   * Rotate the opening angle of clipping on detector geometry.
   * @param angle Angle of rotation of the clipping.
   */
  public rotateOpeningAngleClipping(angle: number) {
    const startingAngle = this.stateManager.getStartClippingAngle();
    this.three.setClippingAngle(startingAngle, angle);
    this.stateManager.setOpeningClippingAngle(angle);
  }

  /**
   * Clip the scene with a plane perpendicular to the beamline.
   * @param enabled If the Z clipping is to be enabled.
   * @param position Position of the plane along Z.
   * @param flip Cut away Z below the position instead of above it.
   */
  public setZClipping(enabled: boolean, position = 0, flip = false) {
    this.three.setZClipping(enabled, position, flip);
    this.stateManager.zClippingEnabled.update(enabled);
    this.stateManager.zClippingPosition.update(position);
    this.stateManager.zClippingFlipped.update(flip);
  }

  /**
   * Get the extent of the detector geometry along the beamline, to be used as
   * the range of the Z clipping position.
   */
  public getZClippingRange(): { min: number; max: number } {
    const box = new Box3().setFromObject(
      this.three.getSceneManager().getGeometries(),
    );
    // No geometry is loaded yet
    if (box.isEmpty()) {
      return { min: -1000, max: 1000 };
    }
    return { min: Math.floor(box.min.z), max: Math.ceil(box.max.z) };
  }

  /**
   * Set if the detector geometry is to be clipped or not.
   * @param value Set clipping to be true or false.
   */
  public setClipping(value: boolean) {
    this.three.setClipping(value);
    this.stateManager.setClippingEnabled(value);
  }

  /**
   * Toggle the clipping of detector geometry. Turning it on clips away half of
   * the geometry. This goes through the state manager, so that the clipping
   * menu and the saved state follow.
   */
  private toggleClipping() {
    const clipping = !this.stateManager.clippingEnabled.value;
    if (clipping) {
      this.rotateStartAngleClipping(0);
      this.rotateOpeningAngleClipping(180);
    }
    this.setClipping(clipping);
  }

  /**
   * Detect the current theme and set it.
   */
  public detectColorScheme() {
    let dark = false; // default to light

    // local storage is used to override OS theme settings
    if (getFromLocalStorage('theme')) {
      if (getFromLocalStorage('theme') === 'dark') {
        dark = true;
      }
    } else if (!window.matchMedia) {
      // matchMedia method not supported
    } else if (matchMedia('(prefers-color-scheme: dark)').matches) {
      // OS theme setting detected as dark
      dark = true;
    }

    // dark theme preferred, set document with a `data-theme` attribute
    this.setDarkTheme(dark);
  }

  /**
   * Set if the theme is to be dark or light.
   * @param dark If the theme is to be dark or light. True for dark and false for light theme.
   */
  public setDarkTheme(dark: boolean) {
    this.darkTheme = dark;
    const theme = dark ? 'dark' : 'light';
    setToLocalStorage('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    this.three.setDarkColor(dark);
  }

  /**
   * Get if the theme is dark or not.
   * @returns If the theme is dark or not.
   */
  public getDarkTheme(): boolean {
    return this.darkTheme;
  }

  /**
   * Set autorotate for the orbit controls.
   * @param rotate If the autorotate is to be set or not.
   */
  public setAutoRotate(rotate: boolean) {
    this.three.autoRotate(rotate);
  }

  /**
   * Get if the orbit controls are auto rotating or not.
   * @returns If the autorotate is on or not.
   */
  public getAutoRotate(): boolean {
    // The controls only exist once the event display is initialised
    return !!this.three.getControlsManager()?.getMainControls()?.autoRotate;
  }

  /**
   * Set whether to show the axis or not
   * @param show If the axis is to be shown or not.
   */
  public setShowAxis(show: boolean) {
    this.three.getSceneManager().setAxis(show);
  }

  /**
   * Translate the cartesian grid
   */
  public translateCartesianGrid(translate: Vector3) {
    this.three.getSceneManager().translateCartesianGrid(translate);
  }

  /**
   * Translate the cartesian labels
   */
  public translateCartesianLabels(translate: Vector3) {
    this.three.getSceneManager().translateCartesianLabels(translate);
  }

  /**
   * Show labels on cartesian grid
   * @param visible if the labels are to be shown or not
   */
  public showLabels(visible: boolean) {
    this.three.getSceneManager().showLabels(visible);
  }

  /**
   * Set whether to show the cartesian or not
   * @param show If the grid is to be shown or not.
   * @param scale The maximum dimensions (height, width, length) of the grid
   * @param config Configuration related to the visibility of the grid, such as visibility of the planes, number of planes in each direction, sparsity of the gridlines
   */
  public setShowCartesianGrid(
    show: boolean,
    scale: number,
    config?: {
      showXY: boolean;
      showYZ: boolean;
      showZX: boolean;
      xDistance: number;
      yDistance: number;
      zDistance: number;
      sparsity: number;
    },
  ) {
    if (typeof config === 'undefined') {
      this.three.getSceneManager().setCartesianGrid(show, scale);
    } else {
      this.three.getSceneManager().setCartesianGrid(show, scale, config);
    }
  }

  /**
   * Returns the cartesian grid configuration
   */
  public getCartesianGridConfig() {
    return this.three.getSceneManager().getCartesianGridConfig();
  }

  /**
   * Set whether to show the eta/phi or not
   * @param show If the grid is to be shown or not.
   */
  public setShowEtaPhiGrid(show: boolean) {
    this.three.getSceneManager().setEtaPhiGrid(show);
  }

  /**
   * Show 3D coordinates where the mouse pointer clicks
   * @param show If the coordinates are to be shown or not.
   */
  public show3DMousePoints(show: boolean) {
    this.three.show3DMousePoints(show);
  }

  /**
   * Show 3D Distance between two clicked points
   */
  public show3DDistance(show: boolean) {
    this.three.show3DDistance(show);
  }

  /**
   * Shift cartesian grid by a mouse click
   */
  public shiftCartesianGridByPointer() {
    this.three.shiftCartesianGrid();
  }

  /**
   * Get preset views from the configuration.
   * @returns Available preset views.
   */
  public getPresetViews(): PresetView[] {
    if (!this.configuration || !this.configuration.presetViews) {
      return [];
    }
    return this.configuration.presetViews;
  }

  /**
   * Get preset animations from the configuration.
   * @returns Available preset animations.
   */
  public getPresetAnimations(): AnimationPreset[] {
    if (this.configuration?.presetAnimations) {
      return this.configuration?.presetAnimations;
    } else {
      return defaultAnimationPresets;
    }
  }

  /**
   * Change camera view to a preset view.
   * @param view Preset view to which the camera has to be transformed.
   */
  public displayView(view: PresetView) {
    this.three.animateCameraTransform(view.cameraPos, view.cameraTarget, 1000);
    if (view.clipping != ClippingSetting.NotForced) {
      this.rotateStartAngleClipping(view.clippingStartAngle);
      this.rotateOpeningAngleClipping(view.clippingOpeningAngle);
      this.setClipping(view.clipping == ClippingSetting.On);
    }
  }

  /**
   * Set the renderer for the secondary overlay canvas.
   * @param overlayCanvas Canvas for which the overlay renderer is to be set.
   */
  public setOverlayRenderer(overlayCanvas: HTMLCanvasElement) {
    this.three.setOverlayRenderer(overlayCanvas);
  }

  /**
   * Enable keyboard controls for some UI manager operations.
   */
  public enableKeyboardControls() {
    // Remove previous keydown listener if exists
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
    }

    // Store and add new keydown listener
    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.shiftKey && !isEditableTarget(e.target)) {
        switch (e.code) {
          case 'KeyT': // shift + "t"
            this.setDarkTheme(!this.getDarkTheme());
            break;
          case 'KeyC': // shift + "c"
            this.toggleClipping();
            break;
        }

        // Shortcut keys for preset views (shift + 1...9)
        if (this.configuration?.presetViews) {
          if (e.code.startsWith('Digit')) {
            const index = parseInt(e.code.slice(-1)) - 1;
            if (this.configuration.presetViews?.[index]) {
              this.displayView(this.configuration.presetViews[index]);
            }
          }
        }
      }
    };
    document.addEventListener('keydown', this.keydownHandler);
  }

  /**
   * Load labels from a file.
   */
  private loadLabelsFile() {
    const eventDataLoader = this.configuration?.eventDataLoader;
    const labelsObject = eventDataLoader?.getLabelsObject();
    if (eventDataLoader && labelsObject) {
      loadFile((data) => {
        console.log('UIManager: loading Labels');
        // The file comes from the user, so it may not be valid JSON. Report
        // the problem instead of throwing out of the callback.
        let labelsObject: any;
        try {
          labelsObject = JSON.parse(data);
        } catch (error) {
          console.error('Could not parse labels file - invalid JSON.', error);
          return;
        }
        const labelKeys = (map: unknown): string[] => {
          if (map === null || typeof map !== 'object') {
            console.warn('Skipping invalid label map:', map);
            return [];
          }
          return Object.keys(map);
        };
        // This contains the names of the labels, but not their colours.
        for (const eventDataType of labelKeys(labelsObject)) {
          for (const collection of labelKeys(labelsObject[eventDataType])) {
            const collectionObject = eventDataLoader.getCollection(
              collection,
              eventDataType,
            );
            if (!collectionObject) {
              console.warn(
                'Skipping labels for a collection not in the current event:',
                eventDataType,
                collection,
              );
              continue;
            }
            for (const labelIndex of labelKeys(
              labelsObject[eventDataType][collection],
            )) {
              const label = labelsObject[eventDataType][collection][labelIndex];
              const objectUuid = collectionObject[labelIndex]?.uuid;
              if (!objectUuid) {
                console.warn(
                  'Skipping label with no target in the current event:',
                  eventDataType,
                  collection,
                  labelIndex,
                );
                continue;
              }
              const labelId = eventDataLoader.addLabelToEventObject(
                label,
                collection,
                Number(labelIndex),
                eventDataType,
              );
              if (labelId === 'Unknown') {
                console.warn(
                  'Skipping label with no target in the current event:',
                  eventDataType,
                  collection,
                  labelIndex,
                );
                continue;
              }
              this.addLabel(labelId);
              this.three.addLabelToObject(label, objectUuid, labelId);
            }
          }
        }
      });
    }
  }

  /**
   * Load previous state of the event data folder in Phoenix menu if any.
   */
  public loadEventFolderPhoenixMenuState() {
    const phoenixMenuUI = this.uiMenus.find(
      (uiMenu) => uiMenu instanceof PhoenixMenuUI,
    ) as PhoenixMenuUI;
    phoenixMenuUI?.loadEventFolderState();
    phoenixMenuUI?.reapplyCollectionCuts();
  }
  /**
   * Get the PhoenixMenuUI instance if one is active.
   * Used by StateManager to access the cut registry for serialization.
   * @returns The PhoenixMenuUI instance, or undefined if not initialized.
   */
  public getPhoenixMenuUI(): PhoenixMenuUI | undefined {
    return this.uiMenus.find((uiMenu) => uiMenu instanceof PhoenixMenuUI) as
      | PhoenixMenuUI
      | undefined;
  }

  /**
   * Get the list of removed geometries from the Phoenix menu.
   * @returns List of removed geometries.
   */
  public getRemovedGeometries() {
    return this.getPhoenixMenuUI()?.getRemovedGeometries() ?? [];
  }

  /**
   * Restore a previously removed geometry back to the scene and the menu.
   * @param idOrName UUID or name of the geometry to restore.
   */
  public restoreGeometry(idOrName: string) {
    this.getPhoenixMenuUI()?.restoreGeometry(idOrName);
  }

  /**
   * Restore all previously removed geometries back to the scene and the menu.
   */
  public restoreAllGeometries() {
    this.getPhoenixMenuUI()?.restoreAllGeometries();
  }

  /**
   * Get all the UI menus.
   * @returns An array containing UI menus. (Phoenix menu, dat.GUI menu etc.)
   */
  public getUIMenus(): PhoenixUI<unknown>[] {
    return this.uiMenus;
  }

  /**
   * Cleanup event listeners and menus before re-initialization.
   */
  public cleanup() {
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    // The options in the menus hold on to the objects they change
    this.clearUI();
    this.uiMenus = [];
  }
}
