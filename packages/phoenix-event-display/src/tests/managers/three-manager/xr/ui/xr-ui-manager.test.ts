import { Box3, Group, Matrix4, PerspectiveCamera, Ray, Vector3 } from 'three';
import { PhoenixMenuNode } from '../../../../../managers/ui-manager/phoenix-menu/phoenix-menu-node';
import { XRUIManager } from '../../../../../managers/three-manager/xr/ui/xr-ui-manager';
import { createFakeCanvas } from './fake-canvas';

/** A ray from a point towards another. */
const rayTo = (from: Vector3, to: Vector3) =>
  new Ray(from.clone(), to.clone().sub(from).normalize());

/** Centre of a panel in world coordinates. */
const centreOf = (ui: XRUIManager, panel: 'toolbar' | 'menu' | 'info') => {
  ui.anchor.updateWorldMatrix(true, true);
  return (ui as any)[panel].mesh.getWorldPosition(new Vector3());
};

describe('XRUIManager', () => {
  let ui: XRUIManager;
  let scene: Group;
  let onClick: jest.Mock;
  const head = new Vector3(0, 0, 0);

  beforeEach(() => {
    ui = new XRUIManager(createFakeCanvas);
    scene = new Group();
    onClick = jest.fn();
    const root = new PhoenixMenuNode('Phoenix Menu');
    root.addChild('Detector', jest.fn());
    ui.setMenuRoot(root);
    ui.setToolbarActions([{ id: 'only', label: 'Only', onClick }]);
  });

  describe('standing in the world', () => {
    beforeEach(() => {
      ui.attach(scene, 'world');
      ui.placeInFrontOf(new Matrix4());
      ui.update();
    });

    it('should be attached with the menu shown', () => {
      expect(ui.isAttached()).toBe(true);
      expect(ui.getLayout()).toBe('world');
      expect(ui.isMenuVisible()).toBe(true);
      expect(ui.anchor.parent).toBe(scene);
    });

    it('should put the panels in front of where the user faces', () => {
      expect(centreOf(ui, 'toolbar').z).toBeLessThan(-0.5);
      expect(centreOf(ui, 'menu').x).toBeLessThan(-0.3);

      // Facing along -x instead, and looking down, which is to be ignored
      const turned = new Matrix4()
        .makeRotationY(Math.PI / 2)
        .multiply(new Matrix4().makeRotationX(-0.5))
        .setPosition(1, 2, 3);
      ui.placeInFrontOf(turned);
      const toolbar = centreOf(ui, 'toolbar');
      expect(toolbar.x).toBeCloseTo(1 - 0.8);
      expect(toolbar.y).toBeCloseTo(2 - 0.42);
      expect(toolbar.z).toBeCloseTo(3);
    });

    it('should press what a ray points at', () => {
      const ray = rayTo(head, centreOf(ui, 'toolbar'));
      const hit = ui.pointerMove(0, ray);
      expect(hit?.distance).toBeCloseTo(centreOf(ui, 'toolbar').length());

      expect(ui.pointerDown(0, ray)).toBe(true);
      expect(ui.pointerUp(0)).toBe(true);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should miss with a ray which points elsewhere', () => {
      const away = new Ray(head.clone(), new Vector3(0, 0, 1));
      expect(ui.pointerMove(0, away)).toBeNull();
      expect(ui.pointerDown(0, away)).toBe(false);
      expect(ui.pointerUp(0)).toBe(false);
    });

    it('should not be hit from behind', () => {
      const centre = centreOf(ui, 'toolbar');
      const behind = centre.clone().multiplyScalar(2);
      expect(ui.pointerMove(0, rayTo(behind, centre))).toBeNull();
    });

    it('should ignore a hidden panel', () => {
      const ray = rayTo(head, centreOf(ui, 'menu'));
      expect(ui.pointerMove(0, ray)).not.toBeNull();
      ui.setMenuVisible(false);
      expect(ui.pointerMove(0, ray)).toBeNull();
      ui.setMenuVisible();
      expect(ui.isMenuVisible()).toBe(true);
    });

    it('should keep a press on its panel when the ray leaves it', () => {
      const ray = rayTo(head, centreOf(ui, 'toolbar'));
      ui.pointerDown(0, ray);

      const off = rayTo(
        head,
        centreOf(ui, 'toolbar').add(new Vector3(2, 0, 0)),
      );
      expect(ui.pointerMove(0, off)?.panel).toBe((ui as any).toolbar);
      ui.pointerUp(0);
      // Released off the button, so it is not a click
      expect(onClick).not.toHaveBeenCalled();
    });

    it('should let a second pointer take over a panel by pressing it', () => {
      const ray = rayTo(head, centreOf(ui, 'toolbar'));
      ui.pointerMove(0, ray);
      ui.pointerMove(1, ray);

      expect(ui.pointerDown(1, ray)).toBe(true);
      ui.pointerUp(1);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should show a cursor where a ray hits, and remove it with its pointer', () => {
      ui.pointerMove(0, rayTo(head, centreOf(ui, 'toolbar')));
      const cursor = (ui as any).pointers.get(0).cursor;
      expect(cursor.visible).toBe(true);
      expect(cursor.parent).toBe(ui.anchor);

      const disposeGeometry = jest.spyOn(cursor.geometry, 'dispose');
      const disposeMaterial = jest.spyOn(cursor.material, 'dispose');
      ui.removePointer(0);
      expect(cursor.parent).toBeNull();
      expect(disposeGeometry).toHaveBeenCalled();
      expect(disposeMaterial).toHaveBeenCalled();
    });

    it('should show and hide information about an object', () => {
      ui.onInfoClosed = jest.fn();
      ui.showInfo('Track', [['pT', '12.5']]);
      expect((ui as any).info.visible).toBe(true);
      // There is room for the menu and the information side by side
      expect(ui.isMenuVisible()).toBe(true);

      (ui as any).info.onClose();
      expect((ui as any).info.visible).toBe(false);
      expect(ui.onInfoClosed).toHaveBeenCalled();
    });

    it('should scroll the panel a pointer is over', () => {
      expect(ui.pointerScroll(0, 100)).toBe(false);
      ui.pointerMove(0, rayTo(head, centreOf(ui, 'menu')));
      expect(ui.pointerScroll(0, 100)).toBe(true);
    });

    it('should detach', () => {
      ui.pointerMove(0, rayTo(head, centreOf(ui, 'toolbar')));
      ui.detach();
      expect(ui.isAttached()).toBe(false);
      expect(ui.pointerMove(0, new Ray())).toBeNull();
    });
  });

  describe('fixed to the view', () => {
    const camera = new PerspectiveCamera(75, 16 / 9, 10, 100000);
    const place = () => {
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      ui.updateHud(camera.matrixWorld, camera.projectionMatrix, 100);
      ui.update();
    };

    beforeEach(() => {
      camera.aspect = 16 / 9;
      camera.position.set(5000, 2000, 8000);
      camera.lookAt(0, 0, 0);
      ui.attach(scene, 'hud');
      place();
    });

    it('should start with the menu hidden, to not cover the view', () => {
      expect(ui.isMenuVisible()).toBe(false);
      ui.setMenuVisible(true);
      expect(ui.isMenuVisible()).toBe(true);
    });

    it('should keep the panels inside the view', () => {
      ui.setMenuVisible(true);
      ui.showInfo('Track', [['pT', '12.5']]);
      place();

      for (const panel of ['toolbar', 'menu', 'info'] as const) {
        const mesh = (ui as any)[panel].mesh;
        const size = new Vector3(0.5, 0.5, 0);
        for (const corner of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          const point = new Vector3(size.x * corner[0], size.y * corner[1], 0)
            .applyMatrix4(mesh.matrixWorld)
            .project(camera);
          expect(Math.abs(point.x)).toBeLessThanOrEqual(1);
          expect(Math.abs(point.y)).toBeLessThanOrEqual(1);
        }
      }
    });

    it('should follow the camera', () => {
      const before = centreOf(ui, 'toolbar');
      camera.position.set(-3000, 100, 200);
      camera.lookAt(0, 0, 0);
      place();
      expect(centreOf(ui, 'toolbar').distanceTo(before)).toBeGreaterThan(1000);
      // Still at the bottom of the view
      const projected = centreOf(ui, 'toolbar').project(camera);
      expect(projected.x).toBeCloseTo(0);
      expect(projected.y).toBeLessThan(-0.5);
    });

    it('should press the toolbar through the bottom of the view', () => {
      const target = centreOf(ui, 'toolbar');
      const ray = rayTo(camera.position, target);
      expect(ui.pointerDown('dom', ray)).toBe(true);
      ui.pointerUp('dom');
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should show the menu or the information where both do not fit', () => {
      // A phone held upright
      camera.aspect = 9 / 19;
      place();

      ui.setMenuVisible(true);
      ui.showInfo('Track', [['pT', '12.5']]);
      expect(ui.isMenuVisible()).toBe(false);
      expect((ui as any).info.visible).toBe(true);

      ui.setMenuVisible(true);
      expect((ui as any).info.visible).toBe(false);
    });

    it('should hide the other panels while the toolbar is collapsed', () => {
      ui.setMenuVisible(true);
      ui.showInfo('Track', [['pT', '12.5']]);

      ui.setToolbarCollapsed();
      expect(ui.isToolbarCollapsed()).toBe(true);
      expect((ui as any).toolbar.isCollapsed()).toBe(true);
      expect((ui as any).menu.visible).toBe(false);
      expect((ui as any).info.visible).toBe(false);

      ui.setToolbarCollapsed();
      expect(ui.isToolbarCollapsed()).toBe(false);
      expect((ui as any).menu.visible).toBe(true);
      expect((ui as any).info.visible).toBe(true);
    });

    it('should not stay collapsed when it is attached again', () => {
      ui.setToolbarCollapsed(true);
      ui.detach();
      ui.attach(scene, 'hud');
      expect(ui.isToolbarCollapsed()).toBe(false);
      expect((ui as any).toolbar.isCollapsed()).toBe(false);
    });

    it('should wrap the toolbar on a narrow view', () => {
      ui.setToolbarActions(
        [1, 2, 3, 4, 5, 6].map((n) => ({
          id: `action-${n}`,
          label: `Action ${n}`,
          onClick: jest.fn(),
        })),
      );
      place();
      const wide = (ui as any).toolbar.height;

      camera.aspect = 9 / 19;
      place();
      expect((ui as any).toolbar.height).toBeGreaterThan(wide);
    });

    it('should shrink the toolbar to keep four buttons in a row', () => {
      ui.setToolbarActions(
        [1, 2, 3, 4].map((n) => ({
          id: `action-${n}`,
          label: `Action ${n}`,
          onClick: jest.fn(),
        })),
      );
      place();
      const oneRow = (ui as any).toolbar.height;

      camera.aspect = 9 / 19;
      place();
      const toolbar = (ui as any).toolbar;
      expect(toolbar.height).toBe(oneRow);
      expect(toolbar.mesh.scale.x).toBeLessThan(toolbar.width);
    });

    it('should keep the toolbar as big on the screen when the phone is turned', () => {
      ui.setToolbarActions(
        [1, 2, 3, 4, 5, 6].map((n) => ({
          id: `action-${n}`,
          label: `Action ${n}`,
          onClick: jest.fn(),
        })),
      );
      // A screen of 900 by 1900 pixels, seen through a lens of a fixed focal
      // length, so that only the field of view changes when it is turned
      const focal = 1000;
      const pixelsPerMetre = (width: number, height: number) => {
        camera.aspect = width / height;
        camera.fov = (2 * Math.atan(height / 2 / focal) * 180) / Math.PI;
        place();
        const toolbar = (ui as any).toolbar;
        toolbar.mesh.updateWorldMatrix(true, false);
        const top = new Vector3(0, 0.5, 0)
          .applyMatrix4(toolbar.mesh.matrixWorld)
          .project(camera);
        const bottom = new Vector3(0, -0.5, 0)
          .applyMatrix4(toolbar.mesh.matrixWorld)
          .project(camera);
        // Pixels on the screen for a metre of the panel, whatever its rows
        return (((top.y - bottom.y) / 2) * height) / toolbar.height;
      };

      const upright = pixelsPerMetre(900, 1900);
      const sideways = pixelsPerMetre(1900, 900);
      camera.fov = 75;
      expect(sideways).toBeGreaterThan(0.9 * upright);
    });
  });

  describe('in kiosk mode', () => {
    const animate = jest.fn();
    const box = new Box3(new Vector3(-2, -1, -4), new Vector3(2, 1, 4));
    const viewer = new Vector3(10, 1.6, 0);
    /** Middle of a button on the ground, in world coordinates. */
    const button = (index: number, count: number) => {
      const mesh = (ui as any).ground.mesh;
      mesh.updateWorldMatrix(true, false);
      return new Vector3((index + 0.5) / count - 0.5, 0, 0).applyMatrix4(
        mesh.matrixWorld,
      );
    };
    const tap = (target: Vector3) => {
      const ray = new Ray(viewer, target.clone().sub(viewer).normalize());
      const pressed = ui.pointerDown(0, ray);
      ui.pointerUp(0);
      return pressed;
    };

    beforeEach(() => {
      animate.mockClear();
      ui.setToolbarActions([
        { id: 'other', label: 'Other', onClick: jest.fn() },
        {
          id: 'animate',
          label: 'Animate',
          onClick: animate,
          showInKiosk: true,
        },
      ]);
      ui.onGroundNeedsPlacing = () => ui.placeGround(box, viewer, -3);
      ui.attach(scene, 'world');
      ui.setKiosk(true);
      ui.update();
    });

    it('should show the buttons on the ground in place of the panels', () => {
      expect(ui.isKiosk()).toBe(true);
      expect((ui as any).ground.visible).toBe(true);
      expect((ui as any).toolbar.visible).toBe(false);
      expect((ui as any).menu.visible).toBe(false);
      expect(ui.groundAnchor.parent).toBe(scene);
    });

    it('should lay the buttons beside the detector, on the side of the viewer', () => {
      const ground = (ui as any).ground;
      const position = ui.groundAnchor.position;
      ground.mesh.updateWorldMatrix(true, false);
      // Beyond the detector towards the viewer, at its bottom
      expect(position.x).toBeGreaterThan(box.max.x);
      expect(position.x).toBeLessThan(viewer.x);
      expect(position.z).toBeCloseTo(0);
      expect(position.y).toBeCloseTo(box.min.y);
      // Facing up
      const normal = new Vector3(0, 0, 1).transformDirection(
        ground.mesh.matrixWorld,
      );
      expect(normal.y).toBeCloseTo(1);
      // The top of the text is away from the viewer
      const top = new Vector3(0, 1, 0).transformDirection(
        ground.mesh.matrixWorld,
      );
      expect(top.x).toBeCloseTo(-1);
    });

    it('should not lay the buttons below the floor', () => {
      ui.placeGround(box, viewer, 0.5);
      expect(ui.groundAnchor.position.y).toBeCloseTo(0.5);
    });

    it('should press a button on the ground', () => {
      expect(tap(button(0, 2))).toBe(true);
      expect(animate).toHaveBeenCalledTimes(1);
    });

    it('should bring the panels back with the last button', () => {
      tap(button(1, 2));
      expect(ui.isKiosk()).toBe(false);
      expect((ui as any).ground.visible).toBe(false);
      expect((ui as any).toolbar.visible).toBe(true);
    });

    it('should stay in kiosk mode when it is attached again', () => {
      const placed = jest.fn();
      ui.onGroundNeedsPlacing = placed;
      ui.detach();
      expect(ui.groundAnchor.parent).toBeNull();
      ui.attach(scene, 'hud');
      expect(ui.isKiosk()).toBe(true);
      expect(placed).toHaveBeenCalledTimes(1);
    });
  });

  it('should add, replace and remove toolbar actions', () => {
    ui.addToolbarAction({ id: 'extra', label: 'Extra', onClick: jest.fn() }, 0);
    expect(ui.getToolbarActions().map((action) => action.id)).toEqual([
      'extra',
      'only',
    ]);

    ui.addToolbarAction({ id: 'only', label: 'Replaced', onClick: jest.fn() });
    expect(ui.getToolbarActions().map((action) => action.label)).toEqual([
      'Extra',
      'Replaced',
    ]);

    ui.removeToolbarAction('extra');
    expect(ui.getToolbarActions()).toHaveLength(1);
  });

  it('should not show the menu when there is none', () => {
    ui.setMenuRoot(undefined);
    ui.attach(scene, 'world');
    expect(ui.isMenuVisible()).toBe(false);
    ui.setMenuVisible(true);
    expect(ui.isMenuVisible()).toBe(false);
  });

  it('should be usable again after it was disposed', () => {
    ui.attach(scene, 'world');
    ui.dispose();
    expect(ui.isAttached()).toBe(false);
    ui.attach(scene, 'world');
    expect(ui.isAttached()).toBe(true);
  });
});
