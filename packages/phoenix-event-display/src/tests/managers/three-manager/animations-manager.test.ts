/**
 * @jest-environment jsdom
 */
import { Easing, Group as TweenGroup } from '@tweenjs/tween.js';
import {
  BoxGeometry,
  Camera,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  AnimationsManager,
  AnimationPreset,
} from '../../../managers/three-manager/animations-manager';
import { RendererManager } from '../../../managers/three-manager/renderer-manager';
import { SceneManager } from '../../../managers/three-manager/scene-manager';

describe('AnimationsManager', () => {
  let animationsManager: AnimationsManager;
  let scene: Scene;
  let camera: Camera;
  let rendererManager: RendererManager;

  beforeEach(() => {
    scene = new Scene();
    camera = new PerspectiveCamera();
    animationsManager = new AnimationsManager(
      scene,
      camera,
      rendererManager,
      new TweenGroup(),
    );
  });

  afterEach(() => {
    animationsManager = undefined;
  });

  it('should get the camera tween for animating camera to a position', () => {
    const camera = (animationsManager as any).activeCamera as Camera;
    const targetPosition = new Vector3(0, 1, 2);
    const tween = animationsManager.getCameraTween(
      Object.values(targetPosition),
      0,
      Easing.Linear.None,
    );

    expect(camera.position).toEqual(new Vector3());
    tween.start().end();
    expect(camera.position).toEqual(targetPosition);
  });

  it('should animate the camera through the event scene', () => {
    jest.spyOn(animationsManager, 'getCameraTween');
    animationsManager.animateThroughEvent([0, 1, 2], 10, () => {});
    expect(animationsManager.getCameraTween).toHaveBeenCalledTimes(29);
  });

  it('should get the positions of hits in a multidimensional array', () => {
    const hits = [2, 4, 5, 1, 5, 1];
    expect((animationsManager as any).getHitsPositions(hits).length).toBe(2);
  });

  it('should restore the labels when there is no event data to animate', () => {
    const labelsGroup = new Object3D();
    labelsGroup.name = SceneManager.LABELS_ID;
    labelsGroup.visible = true;
    scene.add(labelsGroup);

    // No event data has been loaded, so the animation cannot run.
    expect(scene.getObjectByName(SceneManager.EVENT_DATA_ID)).toBeUndefined();

    animationsManager.animateEvent(500);

    expect(labelsGroup.visible).toBe(true);
  });

  it('calls onEnd once when a collision cannot start without event data', () => {
    const onEnd = jest.fn();

    animationsManager.animateEventWithCollision(500, onEnd);

    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  describe('It depends on the event data', () => {
    beforeEach(() => {
      const mockEventData = new Object3D();
      mockEventData.name = SceneManager.EVENT_DATA_ID;
      scene.add(mockEventData);
    });

    it('should animate the propagation and generation of event data', () => {
      jest.spyOn(scene, 'getObjectByName');
      animationsManager.animateEvent(
        500,
        () => {},
        () => {},
      );
      expect(scene.getObjectByName).toHaveBeenCalled();
    });

    it('should keep objects hidden by a cut hidden through the animation', () => {
      const eventData = scene.getObjectByName(SceneManager.EVENT_DATA_ID);
      const collection = new Object3D();
      collection.name = 'CaloCalTopoCluster_xAOD';
      eventData.add(collection);

      // Two clusters, as a collection filter would leave them: the one whose
      // energy fails the cut is already hidden before the animation starts.
      const passingCluster = new Mesh(new BoxGeometry(1, 1, 1));
      passingCluster.name = 'Cluster';
      passingCluster.position.set(10, 0, 0);
      passingCluster.userData = { energy: 1000 };

      const cutCluster = new Mesh(new BoxGeometry(1, 1, 1));
      cutCluster.name = 'Cluster';
      cutCluster.position.set(20, 0, 0);
      cutCluster.userData = { energy: 122411 };
      cutCluster.visible = false;

      collection.add(passingCluster, cutCluster);

      const tweenGroup = (animationsManager as any).tweenGroup as TweenGroup;
      animationsManager.animateEvent(500);

      // Run the animation to completion, which sweeps a sphere of infinite
      // radius over every object.
      tweenGroup.update(performance.now() + 100000);

      expect(passingCluster.visible).toBe(true);
      expect(cutCluster.visible).toBe(false);
    });

    it('should keep a displaced jet anchored at its origin during animateEvent', () => {
      const eventData = scene.getObjectByName(SceneManager.EVENT_DATA_ID);
      const jet = new Mesh(new BoxGeometry(1, 1, 1));
      jet.name = 'Jet';
      jet.position.set(110, -20, 30);
      jet.userData = { origin_X: 10, origin_Y: -20, origin_Z: 30 };
      eventData.add(jet);

      const tweenGroup = (animationsManager as any).tweenGroup as TweenGroup;
      let now = 0;
      const clock = jest
        .spyOn(performance, 'now')
        .mockImplementation(() => now);

      try {
        animationsManager.animateEvent(1000);
        // Check shortly after the tween starts, mid-way, and at completion.
        for (const t of [0, 500, 10000]) {
          now = t;
          tweenGroup.update(t);
          const expectedX = 10 + 100 * jet.scale.x;
          expect(jet.position.x).toBeCloseTo(expectedX, 6);
          expect(jet.position.y).toBeCloseTo(-20, 6);
          expect(jet.position.z).toBeCloseTo(30, 6);
        }
        expect(jet.scale.x).toBeCloseTo(1, 6);
        expect(jet.position.x).toBeCloseTo(110, 6);
      } finally {
        clock.mockRestore();
      }
    });

    it('should restore the labels after a clipping animation', () => {
      const labelsGroup = new Object3D();
      labelsGroup.name = SceneManager.LABELS_ID;
      labelsGroup.visible = true;
      scene.add(labelsGroup);

      // animateEventWithClipping needs a renderer, which the shared setup
      // leaves undefined.
      const tweenGroup = new TweenGroup();
      const manager = new AnimationsManager(
        scene,
        camera,
        {
          getMainRenderer: () => ({ localClippingEnabled: false }),
          setLocalClippingEnabled: jest.fn(),
        } as unknown as RendererManager,
        tweenGroup,
      );

      manager.animateEventWithClipping(500);
      expect(labelsGroup.visible).toBe(false);

      tweenGroup.update(performance.now() + 100000);

      expect(labelsGroup.visible).toBe(true);
    });

    it('should leave labels off after an animation if they were toggled off', () => {
      const labelsGroup = new Object3D();
      labelsGroup.name = SceneManager.LABELS_ID;
      // The user has turned labels off before running the animation.
      labelsGroup.visible = false;
      scene.add(labelsGroup);

      const tweenGroup = (animationsManager as any).tweenGroup as TweenGroup;
      animationsManager.animateEvent(500);
      tweenGroup.update(performance.now() + 100000);

      expect(labelsGroup.visible).toBe(false);
    });

    it('should animate the propagation and generation of event data using clipping planes after particle collison', () => {
      jest.spyOn(animationsManager, 'animateWithCollision');
      animationsManager.animateClippingWithCollision(5000, () => {});
      expect(animationsManager.animateWithCollision).toHaveBeenCalled();
    });

    it('should animate the propagation and generation of event data with particle collison', () => {
      jest.spyOn(animationsManager, 'animateWithCollision');
      animationsManager.animateEventWithCollision(5000, () => {});
      expect(animationsManager.animateWithCollision).toHaveBeenCalled();
    });

    it('should animate scene by animating camera through the scene and animating event collision', () => {
      jest.spyOn(animationsManager, 'getCameraTween');
      const animationPreset: AnimationPreset = {
        name: 'test',
        positions: [
          {
            position: [0, 0, 0],
            duration: 0,
          },
          {
            position: [0, 0, 0],
            duration: 0,
          },
        ],
        animateEventAfterInterval: 1,
        collisionDuration: 1,
      };
      animationsManager.animatePreset(animationPreset, () => {});
      expect(animationsManager.getCameraTween).toHaveBeenCalled();
    });

    it('should dispose temporary SphereGeometry in animateEventWithClipping', () => {
      const disposeSpy = jest.spyOn(SphereGeometry.prototype, 'dispose');
      const tweenGroup = new TweenGroup();
      const manager = new AnimationsManager(
        scene,
        camera,
        {
          getMainRenderer: () => ({ localClippingEnabled: false }),
          setLocalClippingEnabled: jest.fn(),
        } as unknown as RendererManager,
        tweenGroup,
      );

      manager.animateEventWithClipping(500);
      expect(disposeSpy).toHaveBeenCalled();
      disposeSpy.mockRestore();
    });

    it('should dispose particle geometry and material after collideParticles completes', () => {
      const geomDisposeSpy = jest.spyOn(SphereGeometry.prototype, 'dispose');
      const matDisposeSpy = jest.spyOn(MeshBasicMaterial.prototype, 'dispose');
      const onEnd = jest.fn();
      const tweenGroup = (animationsManager as any).tweenGroup as TweenGroup;

      animationsManager.collideParticles(100, 10, 5000, undefined, onEnd);
      tweenGroup.update(performance.now() + 10000);

      expect(onEnd).toHaveBeenCalled();
      expect(geomDisposeSpy).toHaveBeenCalled();
      expect(matDisposeSpy).toHaveBeenCalled();
      geomDisposeSpy.mockRestore();
      matDisposeSpy.mockRestore();
    });
  });

  it('should restore the event when animations overlap', () => {
    const tweenGroup = new TweenGroup();
    const manager = new AnimationsManager(
      scene,
      camera,
      rendererManager,
      tweenGroup,
    );
    const eventData = new Object3D();
    eventData.name = SceneManager.EVENT_DATA_ID;
    const jet = new Mesh(new BoxGeometry());
    jet.name = 'Jet';
    const cluster = new Mesh(new BoxGeometry());
    cluster.position.set(2900, 0, 0);
    eventData.add(jet, cluster);
    scene.add(eventData);

    const onStart = jest.fn();
    const onEnd = jest.fn();
    const start = performance.now();

    // Start a second animation while the first one is still running.
    manager.animateEvent(1000);
    tweenGroup.update(start + 200);
    manager.animateEvent(1000, onEnd, onStart);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);

    // Run the animation and its chained tween to the end.
    tweenGroup.update(start + 5000);
    tweenGroup.update(start + 10000);
    expect(jet.scale.x).toBeCloseTo(1);
    expect(cluster.visible).toBe(true);

    // A new animation can start once the first one has ended.
    manager.animateEvent(1000);
    expect(cluster.visible).toBe(false);
  });

  it.each([true, false])(
    'should restore labels with visibility %s after overlapping presets',
    (visible) => {
      const tweenGroup = new TweenGroup();
      const manager = new AnimationsManager(
        scene,
        camera,
        rendererManager,
        tweenGroup,
      );
      const labelsGroup = new Object3D();
      labelsGroup.name = SceneManager.LABELS_ID;
      labelsGroup.visible = visible;
      scene.add(labelsGroup);
      const preset: AnimationPreset = {
        name: 'Test preset',
        positions: [{ position: [0, 0, 10], duration: 1000 }],
      };
      const start = performance.now();

      // Start a second preset while the first one is still running.
      manager.animatePreset(preset);
      tweenGroup.update(start + 500);
      manager.animatePreset(preset);
      expect(labelsGroup.visible).toBe(false);

      tweenGroup.update(start + 5000);
      expect(labelsGroup.visible).toBe(visible);
    },
  );

  describe.each([true, false])(
    'overlapping animations with labels visibility %s',
    (visible) => {
      const kinds = ['preset', 'event', 'clipping'] as const;
      const pairs = kinds.flatMap((first) =>
        kinds.map((second) => [first, second] as const),
      );

      it.each(pairs)('should restore the labels after %s and %s', (...pair) => {
        const tweenGroup = new TweenGroup();
        const renderer = { localClippingEnabled: true };
        const manager = new AnimationsManager(
          scene,
          camera,
          { getMainRenderer: () => renderer } as unknown as RendererManager,
          tweenGroup,
        );
        const eventData = new Object3D();
        eventData.name = SceneManager.EVENT_DATA_ID;
        const labelsGroup = new Object3D();
        labelsGroup.name = SceneManager.LABELS_ID;
        labelsGroup.visible = visible;
        scene.add(eventData, labelsGroup);
        const play = {
          preset: () =>
            manager.animatePreset({
              name: 'Test preset',
              positions: [{ position: [0, 0, 10], duration: 1000 }],
            }),
          event: () => manager.animateEvent(1000),
          clipping: () => manager.animateEventWithClipping(1000),
        };
        let now = 0;
        const clock = jest
          .spyOn(performance, 'now')
          .mockImplementation(() => now);

        play[pair[0]]();
        for (; now < 500; now += 50) tweenGroup.update(now);
        play[pair[1]]();
        for (; now < 900; now += 50) tweenGroup.update(now);
        expect(labelsGroup.visible).toBe(false);

        for (; now < 5000; now += 50) tweenGroup.update(now);
        clock.mockRestore();
        expect(labelsGroup.visible).toBe(visible);
      });
    },
  );
});
