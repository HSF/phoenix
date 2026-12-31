import {
  Box3,
  CircleGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  Ray,
  Vector3,
} from 'three';
import type { PhoenixMenuNode } from '../../../ui-manager/phoenix-menu/phoenix-menu-node';
import { XRCanvasPanel, clamp01 } from './xr-canvas-panel';
import { XRInfoPanel } from './xr-info-panel';
import { XRMenuPanel } from './xr-menu-panel';
import { XRToolbarPanel, type XRToolbarAction } from './xr-toolbar-panel';

/**
 * How the XR user interface is laid out.
 * - `world`: panels standing in the world around the user, for headsets.
 * - `hud`: panels fixed to the view, for a handheld screen.
 */
export type XRUILayout = 'world' | 'hud';

/** Where a pointer ray hits the XR user interface. */
export interface XRUIHit {
  /** Panel which is hit. */
  panel: XRCanvasPanel;
  /** Horizontal position on the panel, 0 at the left edge and 1 at the right. */
  u: number;
  /** Vertical position on the panel, 0 at the bottom edge and 1 at the top. */
  v: number;
  /** Distance from the origin of the ray, in world units. */
  distance: number;
  /** Point which is hit, in world coordinates. */
  point: Vector3;
}

/** What is known about one pointer. */
interface PointerState {
  /** Panel the pointer is over and which follows its movement. */
  hovered?: XRCanvasPanel;
  /** Panel the pointer is pressing. It keeps the pointer until released. */
  captured?: XRCanvasPanel;
  /** Dot showing where the ray of the pointer hits a panel. */
  cursor?: Mesh;
}

/**
 * Length of the longer side of the view in the units of the `hud` layout.
 * Sizing by the longer side keeps the panels the same size on the screen
 * when a phone is turned between upright and sideways.
 */
const HUD_SIZE = 1.3;
/** Margin between the panels and the edge of the view in the `hud` layout. */
const HUD_MARGIN = 0.03;
/** Fewest buttons in a full row of the toolbar in the `hud` layout. */
const HUD_MIN_COLUMNS = 4;

/** Width of the buttons on the ground, as a fraction of that of the detector. */
const GROUND_WIDTH = 0.8;
/** Gap between the detector and the buttons on the ground, as a fraction of their width. */
const GROUND_GAP = 0.15;

/**
 * The user interface shown inside the 3D scene in VR and AR, where the web
 * page with its Phoenix menu and bottom bar cannot be seen: a toolbar, the
 * Phoenix menu and a panel for the selected object.
 *
 * In kiosk mode all of that is replaced by a few big buttons lying on the
 * ground next to the detector, for when it has to be very simple.
 *
 * It is independent of WebXR. Whoever uses it tells it where the head or the
 * camera is and feeds it pointer rays, which can come from VR controllers,
 * from taps on a handheld AR screen or from a mouse.
 */
export class XRUIManager {
  /** Group holding the panels. Its name keeps it apart from the event display's own objects. */
  public readonly anchor = new Group();
  /** Called when something was changed through the menu. */
  public onStateChange?: () => void;
  /** Called when the info panel is closed. */
  public onInfoClosed?: () => void;
  /** Group holding the buttons on the ground, which stay with the detector. */
  public readonly groundAnchor = new Group();
  /**
   * Called when the buttons on the ground come into use and have to be put
   * next to the detector with `placeGround`.
   */
  public onGroundNeedsPlacing?: () => void;

  /** The toolbar. */
  private toolbar?: XRToolbarPanel;
  /** The Phoenix menu. */
  private menu?: XRMenuPanel;
  /** The panel for the selected object. */
  private info?: XRInfoPanel;
  /** The buttons on the ground of kiosk mode. */
  private ground?: XRToolbarPanel;
  /** Whether only the buttons on the ground are shown. */
  private kiosk = false;
  /** Root node of the Phoenix menu. */
  private menuRoot?: PhoenixMenuNode;
  /** Buttons of the toolbar. */
  private actions: XRToolbarAction[] = [];
  /** Function returning the status text of the toolbar. */
  private status?: () => string;
  /** Current layout. */
  private layout: XRUILayout = 'world';
  /** Whether the menu is shown. */
  private menuVisible = true;
  /** Whether the info panel is shown. */
  private infoVisible = false;
  /** Whether the toolbar is collapsed and the other panels are hidden. */
  private toolbarCollapsed = false;
  /** Whether the view is too narrow for the menu next to the info panel. */
  private narrow = false;
  /** Pointers by their ID. */
  private pointers = new Map<number | string, PointerState>();

  // Scratch objects, to not allocate on every frame

  /** Scratch matrix for an inverse. */
  private readonly inverse = new Matrix4();
  /** Scratch matrix. */
  private readonly matrix = new Matrix4();
  /** Scratch ray in the coordinates of a panel. */
  private readonly localRay = new Ray();
  /** Scratch position. */
  private readonly position = new Vector3();
  /** Scratch rotation. */
  private readonly quaternion = new Quaternion();
  /** Scratch scale. */
  private readonly scale = new Vector3();

  /**
   * Create the XR user interface. Its panels are only created when it is
   * first attached, so it costs nothing where XR is never used.
   * @param createCanvas Function creating the canvas of a panel, for
   * environments without a canvas of their own.
   */
  constructor(private createCanvas?: () => HTMLCanvasElement) {
    this.anchor.name = 'XR_UI';
    this.groundAnchor.name = 'XR_UI_GROUND';
  }

  /**
   * Set the Phoenix menu to show.
   * @param root Root node of the Phoenix menu.
   */
  public setMenuRoot(root?: PhoenixMenuNode) {
    this.menuRoot = root;
    this.menu?.setRoot(root);
  }

  /**
   * Set the buttons of the toolbar.
   * @param actions Actions, in the order of their buttons.
   */
  public setToolbarActions(actions: XRToolbarAction[]) {
    this.actions = [...actions];
    this.toolbar?.setActions(this.actions);
    this.ground?.setActions(this.groundActions());
  }

  /**
   * Get the buttons of the toolbar.
   * @returns The actions, in the order of their buttons.
   */
  public getToolbarActions(): XRToolbarAction[] {
    return [...this.actions];
  }

  /**
   * Add a button to the toolbar, replacing one with the same ID.
   * @param action Action of the button.
   * @param index Position of the button. At the end if not given.
   */
  public addToolbarAction(action: XRToolbarAction, index?: number) {
    const actions = this.actions.filter((other) => other.id !== action.id);
    actions.splice(index ?? actions.length, 0, action);
    this.setToolbarActions(actions);
  }

  /**
   * Remove a button from the toolbar.
   * @param id ID of the action of the button.
   */
  public removeToolbarAction(id: string) {
    this.setToolbarActions(this.actions.filter((action) => action.id !== id));
  }

  /**
   * Set the status text of the toolbar, like the name of the event.
   * @param status Function returning the text.
   */
  public setStatus(status?: () => string) {
    this.status = status;
    this.toolbar?.setStatus(status);
  }

  /**
   * Show the user interface.
   * @param parent Object to add the user interface to. For the `world`
   * layout this is what moves with the user, for the `hud` layout the scene.
   * @param layout How to lay out the panels.
   */
  public attach(parent: Object3D, layout: XRUILayout) {
    this.ensurePanels();
    this.clearPointers();
    this.layout = layout;
    this.anchor.position.set(0, 0, 0);
    this.anchor.quaternion.identity();
    this.anchor.scale.setScalar(1);
    parent.add(this.anchor);
    // The buttons on the ground do not move with the user or the view
    let root = parent;
    while (root.parent) root = root.parent;
    root.add(this.groundAnchor);

    // On a handheld screen the menu would cover most of the view
    this.menuVisible = layout === 'world' && !!this.menuRoot;
    this.infoVisible = false;
    this.toolbarCollapsed = false;
    this.toolbar?.setCollapsed(false);
    this.applyVisibility();
    if (layout === 'world') this.applyWorldLayout();
    this.panels().forEach((panel) => panel.invalidate());
    if (this.kiosk) this.onGroundNeedsPlacing?.();
  }

  /** Hide the user interface. */
  public detach() {
    this.clearPointers();
    this.anchor.removeFromParent();
    this.groundAnchor.removeFromParent();
  }

  /**
   * Whether the user interface is shown.
   * @returns Whether it is attached to a parent.
   */
  public isAttached(): boolean {
    return this.anchor.parent !== null;
  }

  /**
   * Get the current layout.
   * @returns The layout.
   */
  public getLayout(): XRUILayout {
    return this.layout;
  }

  /**
   * Show or hide the menu.
   * @param visible Whether to show it. Toggles if not given.
   */
  public setMenuVisible(visible: boolean = !this.menuVisible) {
    this.menuVisible = visible && !!this.menuRoot;
    // Where both do not fit, the one asked for replaces the other
    if (this.menuVisible && this.narrow) this.infoVisible = false;
    this.applyVisibility();
  }

  /**
   * Whether the menu is shown.
   * @returns Whether the menu is shown.
   */
  public isMenuVisible(): boolean {
    return this.menuVisible;
  }

  /**
   * Collapse the toolbar to the buttons which stay when collapsed and hide
   * the other panels, to clear the view, or bring them all back.
   * @param collapsed Whether to collapse. Toggles if not given.
   */
  public setToolbarCollapsed(collapsed: boolean = !this.toolbarCollapsed) {
    this.toolbarCollapsed = collapsed;
    this.toolbar?.setCollapsed(collapsed);
    this.applyVisibility();
  }

  /**
   * Whether the toolbar is collapsed.
   * @returns Whether the toolbar is collapsed.
   */
  public isToolbarCollapsed(): boolean {
    return this.toolbarCollapsed;
  }

  /**
   * Turn kiosk mode on or off. In kiosk mode the toolbar, the menu and the
   * info panel are replaced by buttons lying on the ground next to the
   * detector: those of the toolbar actions with `showInKiosk`, and one to
   * leave kiosk mode. It stays on from one session to the next.
   * @param kiosk Whether to turn kiosk mode on. Toggles if not given.
   */
  public setKiosk(kiosk: boolean = !this.kiosk) {
    if (kiosk === this.kiosk) return;
    this.kiosk = kiosk;
    this.clearPointers();
    this.applyVisibility();
    this.panels().forEach((panel) => panel.invalidate());
    if (kiosk && this.isAttached()) this.onGroundNeedsPlacing?.();
  }

  /**
   * Whether kiosk mode is on.
   * @returns Whether kiosk mode is on.
   */
  public isKiosk(): boolean {
    return this.kiosk;
  }

  /**
   * Lay the buttons of kiosk mode on the ground next to the detector, on the
   * side of the viewer and readable from there.
   * @param box Box around the detector, in world coordinates.
   * @param viewer Where the viewer is, in world coordinates.
   * @param floor Height of the floor in world coordinates, if it is known.
   * The buttons lie at the bottom of the detector, but not below the floor.
   */
  public placeGround(box: Box3, viewer: Vector3, floor?: number) {
    const ground = this.ground;
    if (!ground || box.isEmpty()) return;
    const centre = box.getCenter(new Vector3());
    const half = box.getSize(new Vector3()).multiplyScalar(0.5);

    // Horizontal direction from the detector to the viewer
    const towards = new Vector3(viewer.x - centre.x, 0, viewer.z - centre.z);
    if (towards.lengthSq() < 1e-12) towards.set(0, 0, 1);
    towards.normalize();

    const width = GROUND_WIDTH * Math.max(half.x, half.z);
    const scale = width / ground.width;
    const depth = ground.height * scale;
    // How far it is from the centre of the box to its side, towards the viewer
    const reach = Math.min(
      half.x / Math.max(Math.abs(towards.x), 1e-9),
      half.z / Math.max(Math.abs(towards.z), 1e-9),
    );

    this.groundAnchor.position
      .copy(centre)
      .addScaledVector(towards, reach + GROUND_GAP * width + depth / 2)
      .setY(Math.max(box.min.y, floor ?? -Infinity));
    // Lying face up, with the top of the text away from the viewer
    const up = new Vector3(0, 1, 0);
    const top = towards.clone().negate();
    this.groundAnchor.quaternion.setFromRotationMatrix(
      this.matrix.makeBasis(new Vector3().crossVectors(top, up), top, up),
    );
    this.groundAnchor.scale.setScalar(1);
    ground.setDisplayScale(scale);
    ground.mesh.position.set(0, 0, 0);
    ground.mesh.rotation.set(0, 0, 0);
  }

  /**
   * Show information about an object in the info panel.
   * @param title Title, usually the name of the object.
   * @param entries Lines of information as pairs of name and value.
   */
  public showInfo(title: string, entries: [string, string][]) {
    this.info?.setContent(title, entries);
    this.infoVisible = true;
    if (this.narrow) this.menuVisible = false;
    this.applyVisibility();
  }

  /** Hide the info panel. */
  public hideInfo() {
    this.infoVisible = false;
    this.applyVisibility();
  }

  /**
   * Repaint the panels which changed. To be called on every frame.
   * @param time Current time in milliseconds.
   */
  public update(time: number = 0) {
    if (!this.isAttached()) return;
    this.panels().forEach((panel) => panel.update(time));
  }

  /**
   * Stand the panels in front of the user. For the `world` layout, to be
   * called when the session starts and whenever the user asks to bring the
   * panels back.
   * @param headMatrixWorld World matrix of the head of the user.
   */
  public placeInFrontOf(headMatrixWorld: Matrix4) {
    const parent = this.anchor.parent;
    if (!parent || this.layout !== 'world') return;
    parent.updateWorldMatrix(true, false);
    this.matrix
      .copy(parent.matrixWorld)
      .invert()
      .multiply(headMatrixWorld)
      .decompose(this.position, this.quaternion, this.scale);

    // Only the direction the user faces matters, not where they look up or down
    const forward = new Vector3(0, 0, -1).applyQuaternion(this.quaternion);
    forward.y = 0;
    const yaw =
      forward.lengthSq() > 1e-6 ? Math.atan2(-forward.x, -forward.z) : 0;
    this.anchor.position.copy(this.position);
    this.anchor.rotation.set(0, yaw, 0);
    this.anchor.scale.setScalar(1);
  }

  /**
   * Fix the panels to the view. For the `hud` layout, to be called on every
   * frame.
   * @param cameraMatrixWorld World matrix of the camera.
   * @param projectionMatrix Projection matrix of the camera.
   * @param distance Distance from the camera to put the panels at, which has
   * to be between its near and far planes.
   */
  public updateHud(
    cameraMatrixWorld: Matrix4,
    projectionMatrix: Matrix4,
    distance: number,
  ) {
    const parent = this.anchor.parent;
    const { toolbar, menu, info } = this;
    if (!parent || !toolbar || !menu || !info || this.layout !== 'hud') return;

    // Half the size of the view at the distance of the panels
    const e = projectionMatrix.elements;
    const isOrthographic = e[15] === 1;
    const halfHeight = (isOrthographic ? 1 : distance) / e[5];
    const halfWidth = (isOrthographic ? 1 : distance) / e[0];
    if (!(halfHeight > 0) || !(halfWidth > 0)) return;

    // The panels are laid out in a view whose longer side is HUD_SIZE long,
    // scaled to the real one. Going by the height alone would make them less
    // than half as big on a phone turned sideways, too small to tap.
    const scale = (2 * Math.max(halfHeight, halfWidth)) / HUD_SIZE;
    const hw = halfWidth / scale;
    const hh = halfHeight / scale;
    const availableWidth = 2 * hw - 2 * HUD_MARGIN;

    // A row has at least HUD_MIN_COLUMNS buttons, shrunk to fit where the
    // view is too narrow for them, as that of a phone held upright is
    toolbar.setMaxColumns(
      Math.max(HUD_MIN_COLUMNS, availableWidth / XRToolbarPanel.BUTTON_PITCH),
    );
    const toolbarScale = Math.min(1, availableWidth / toolbar.width);
    toolbar.setDisplayScale(toolbarScale);
    const toolbarHeight = toolbar.height * toolbarScale;
    toolbar.mesh.position.set(0, -hh + HUD_MARGIN + toolbarHeight / 2, 0);
    toolbar.mesh.rotation.set(0, 0, 0);

    const availableHeight = 2 * hh - 3 * HUD_MARGIN - toolbarHeight;
    const narrow = availableWidth < menu.width + info.width + HUD_MARGIN;
    if (narrow !== this.narrow) {
      this.narrow = narrow;
      if (narrow && this.menuVisible && this.infoVisible) {
        this.menuVisible = false;
        this.applyVisibility();
      }
    }

    const fit = (panel: XRCanvasPanel, side: number) => {
      const panelScale = Math.min(
        1,
        availableWidth / panel.width,
        availableHeight / panel.height,
      );
      panel.setDisplayScale(panelScale);
      panel.mesh.position.set(
        side * (hw - HUD_MARGIN - (panel.width * panelScale) / 2),
        hh - HUD_MARGIN - (panel.height * panelScale) / 2,
        0,
      );
      panel.mesh.rotation.set(0, 0, 0);
    };
    fit(menu, -1);
    fit(info, 1);

    // Put the anchor in front of the camera
    parent.updateWorldMatrix(true, false);
    this.matrix
      .copy(parent.matrixWorld)
      .invert()
      .multiply(cameraMatrixWorld)
      .multiply(this.inverse.makeTranslation(0, 0, -distance))
      .decompose(this.position, this.quaternion, this.scale);
    this.anchor.position.copy(this.position);
    this.anchor.quaternion.copy(this.quaternion);
    this.anchor.scale.copy(this.scale).multiplyScalar(scale);
  }

  /**
   * Move a pointer.
   * @param id ID of the pointer, like the index of a controller.
   * @param ray Ray of the pointer in world coordinates.
   * @returns Where the ray hits the user interface, or null if it does not.
   */
  public pointerMove(id: number | string, ray: Ray): XRUIHit | null {
    if (!this.isAttached()) return null;
    const state = this.pointerState(id);
    this.anchor.updateWorldMatrix(true, true);
    this.groundAnchor.updateWorldMatrix(true, true);

    // A pressed panel keeps the pointer, also when it moves off the panel
    if (state.captured) {
      const hit = this.intersect(ray, state.captured, true);
      if (hit) {
        state.captured.pointerMove(clamp01(hit.u), clamp01(hit.v));
        this.showCursor(state, hit);
      }
      return hit;
    }

    let hit: XRUIHit | null = null;
    for (const panel of this.panels()) {
      if (!panel.visible) continue;
      const panelHit = this.intersect(ray, panel);
      if (panelHit && (!hit || panelHit.distance < hit.distance)) {
        hit = panelHit;
      }
    }

    if (state.hovered && state.hovered !== hit?.panel) {
      state.hovered.pointerLeave();
      state.hovered = undefined;
    }
    // A panel follows one pointer at a time: the first to arrive, until
    // another one presses it.
    if (hit && !this.isUsedByOther(hit.panel, state)) {
      state.hovered = hit.panel;
      hit.panel.pointerMove(hit.u, hit.v);
    }
    this.showCursor(state, hit);
    return hit;
  }

  /**
   * Press with a pointer.
   * @param id ID of the pointer.
   * @param ray Ray of the pointer in world coordinates.
   * @returns Whether the press was on the user interface.
   */
  public pointerDown(id: number | string, ray: Ray): boolean {
    const state = this.pointerState(id);
    if (state.captured) return true;
    const hit = this.pointerMove(id, ray);
    if (!hit) return false;

    for (const other of this.pointers.values()) {
      if (other === state) continue;
      // A panel pressed by another pointer swallows the press
      if (other.captured === hit.panel) return true;
      if (other.hovered === hit.panel) other.hovered = undefined;
    }
    state.hovered = hit.panel;
    state.captured = hit.panel;
    hit.panel.pointerDown(hit.u, hit.v);
    return true;
  }

  /**
   * Release the press of a pointer.
   * @param id ID of the pointer.
   * @returns Whether the press was on the user interface.
   */
  public pointerUp(id: number | string): boolean {
    const state = this.pointers.get(id);
    if (!state?.captured) return false;
    const panel = state.captured;
    state.captured = undefined;
    panel.pointerUp();
    return true;
  }

  /**
   * Scroll the panel a pointer is over.
   * @param id ID of the pointer.
   * @param pixels Distance to scroll by. Positive scrolls further down.
   * @returns Whether the pointer is over a panel.
   */
  public pointerScroll(id: number | string, pixels: number): boolean {
    const state = this.pointers.get(id);
    const panel = state?.captured ?? state?.hovered;
    if (!panel) return false;
    panel.scrollBy(pixels);
    return true;
  }

  /**
   * Forget a pointer, like a controller which was switched off.
   * @param id ID of the pointer.
   */
  public removePointer(id: number | string) {
    const state = this.pointers.get(id);
    if (!state) return;
    (state.captured ?? state.hovered)?.pointerLeave();
    if (state.cursor) {
      state.cursor.removeFromParent();
      state.cursor.geometry.dispose();
      (state.cursor.material as MeshBasicMaterial).dispose();
    }
    this.pointers.delete(id);
  }

  /** Free the GPU resources of the user interface. */
  public dispose() {
    this.detach();
    this.panels().forEach((panel) => panel.dispose());
    this.toolbar = this.menu = this.info = this.ground = undefined;
  }

  /** The panels which exist. */
  private panels(): XRCanvasPanel[] {
    return [this.toolbar, this.menu, this.info, this.ground].filter(
      (panel): panel is XRToolbarPanel | XRMenuPanel | XRInfoPanel => !!panel,
    );
  }

  /** The buttons on the ground: those chosen for kiosk mode and the way out. */
  private groundActions(): XRToolbarAction[] {
    return [
      ...this.actions.filter((action) => action.showInKiosk),
      {
        id: 'leave-kiosk',
        label: 'Full\nmenu',
        onClick: () => this.setKiosk(false),
      },
    ];
  }

  /** Create the panels if they do not exist yet. */
  private ensurePanels() {
    if (this.toolbar) return;
    this.toolbar = new XRToolbarPanel(this.createCanvas?.());
    this.menu = new XRMenuPanel(this.createCanvas?.());
    this.info = new XRInfoPanel(this.createCanvas?.());
    this.ground = new XRToolbarPanel(this.createCanvas?.());
    this.ground.setActions(this.groundActions());
    this.groundAnchor.add(this.ground.mesh);

    this.toolbar.setActions(this.actions);
    this.toolbar.setStatus(this.status);
    this.menu.setRoot(this.menuRoot);
    this.menu.onChange = () => this.onStateChange?.();
    this.info.onClose = () => {
      this.hideInfo();
      this.onInfoClosed?.();
    };
    [this.toolbar, this.menu, this.info].forEach((panel) =>
      this.anchor.add(panel.mesh),
    );
  }

  /** Show and hide the panels as the state says. */
  private applyVisibility() {
    const expanded = !this.toolbarCollapsed && !this.kiosk;
    if (this.toolbar) this.toolbar.visible = !this.kiosk;
    if (this.menu) this.menu.visible = expanded && this.menuVisible;
    if (this.info) this.info.visible = expanded && this.infoVisible;
    if (this.ground) this.ground.visible = this.kiosk;
  }

  /**
   * Arrange the panels around the anchor, which is at the head of the user
   * facing where they face: the toolbar below the line of sight, the menu to
   * the left and the info panel to the right, all turned towards the user.
   */
  private applyWorldLayout() {
    const { toolbar, menu, info } = this;
    if (!toolbar || !menu || !info) return;
    toolbar.setMaxColumns(8);
    [toolbar, menu, info].forEach((panel) => panel.setDisplayScale(1));
    toolbar.mesh.position.set(0, -0.42, -0.8);
    toolbar.mesh.rotation.set(-0.48, 0, 0);
    menu.mesh.position.set(-0.62, -0.05, -0.8);
    menu.mesh.rotation.set(0, 0.66, 0);
    info.mesh.position.set(0.62, 0.05, -0.8);
    info.mesh.rotation.set(0, -0.66, 0);
  }

  /** Get what is known about a pointer, starting to track it if it is new. */
  private pointerState(id: number | string): PointerState {
    let state = this.pointers.get(id);
    if (!state) {
      state = {};
      this.pointers.set(id, state);
    }
    return state;
  }

  /** Forget all pointers. */
  private clearPointers() {
    [...this.pointers.keys()].forEach((id) => this.removePointer(id));
  }

  /** Whether a panel is hovered or pressed by a pointer other than the given one. */
  private isUsedByOther(panel: XRCanvasPanel, state: PointerState): boolean {
    for (const other of this.pointers.values()) {
      if (
        other !== state &&
        (other.captured === panel || other.hovered === panel)
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Intersect a ray with a panel.
   * @param ray Ray in world coordinates.
   * @param panel Panel to intersect with.
   * @param unbounded Whether to also return a hit outside the panel, on its plane.
   * @returns The hit, or null if the ray misses the panel.
   */
  private intersect(
    ray: Ray,
    panel: XRCanvasPanel,
    unbounded: boolean = false,
  ): XRUIHit | null {
    const mesh = panel.mesh;
    // In the coordinates of the mesh the panel is the unit square at z = 0
    this.inverse.copy(mesh.matrixWorld).invert();
    this.localRay.copy(ray).applyMatrix4(this.inverse);
    const { origin, direction } = this.localRay;
    // Only from the front
    if (origin.z <= 0 || direction.z >= -1e-9) return null;

    const t = -origin.z / direction.z;
    const x = origin.x + direction.x * t;
    const y = origin.y + direction.y * t;
    if (!unbounded && (Math.abs(x) > 0.5 || Math.abs(y) > 0.5)) return null;

    const point = new Vector3(x, y, 0).applyMatrix4(mesh.matrixWorld);
    return {
      panel,
      u: x + 0.5,
      v: y + 0.5,
      distance: point.distanceTo(ray.origin),
      point,
    };
  }

  /** Show the cursor of a pointer where its ray hits, or hide it. */
  private showCursor(state: PointerState, hit: XRUIHit | null) {
    // A screen which is tapped or a mouse has no use for a cursor
    if (!hit || this.layout !== 'world') {
      if (state.cursor) state.cursor.visible = false;
      return;
    }
    if (!state.cursor) {
      state.cursor = new Mesh(
        new CircleGeometry(0.007, 20),
        new MeshBasicMaterial({
          color: 0xffffff,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      state.cursor.renderOrder = 10001;
    }
    if (state.cursor.parent !== this.anchor) this.anchor.add(state.cursor);
    state.cursor.visible = true;
    state.cursor.position.copy(this.anchor.worldToLocal(hit.point.clone()));
    // Turned like the panel, which need not be in the same group
    state.cursor.quaternion
      .copy(this.anchor.getWorldQuaternion(this.quaternion))
      .invert()
      .multiply(hit.panel.mesh.getWorldQuaternion(this.quaternion));
  }
}
