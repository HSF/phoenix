import { Easing, Group as TweenGroup, Tween } from '@tweenjs/tween.js';
import {
  TubeGeometry,
  BufferGeometry,
  Vector3,
  Color,
  MeshBasicMaterial,
  Mesh,
  SphereGeometry,
  Sphere,
  Object3D,
  BufferAttribute,
  Scene,
  Camera,
  Plane,
  Group,
} from 'three';
import { SceneManager } from './scene-manager';
import { RendererManager } from './renderer-manager';
import { TracksMesh } from '../../loaders/objects/tracks';

/** Type for animation preset. */
export interface AnimationPreset {
  /** Positions with duration and easing of each tween forming a path. */
  positions: {
    position: number[];
    target?: number[];
    zoom?: number;
    duration: number;
    easing?: any;
  }[];
  /** Time after which to start the event collision animation. */
  animateEventAfterInterval?: number;
  /** Duration of the event collision. */
  collisionDuration?: number;
  /** Name of the Animation */
  name: string;
}

/**
 * Manager for managing animation related operations using three.js and tween.js.
 */
export class AnimationsManager {
  /** Whether the event data is currently being animated by `animateEvent`. */
  private isAnimatingEvent: boolean = false;
  /** Number of running animations that hide the labels. */
  private animationsHidingLabels: number = 0;
  /** Whether labels were visible before the running animations hid them. */
  private labelsVisibleBefore: boolean = true;

  /**
   * Constructor for the animation manager.
   * @param scene Three.js scene containing all the objects and event data.
   * @param activeCamera Currently active camera.
   * @param rendererManager Manager for managing event display's renderer related functions.
   */
  constructor(
    private scene: Scene,
    private activeCamera: Camera,
    private rendererManager: RendererManager,
    private tweenGroup: TweenGroup,
  ) {
    this.animateEvent = this.animateEvent.bind(this);
    this.animateEventWithClipping = this.animateEventWithClipping.bind(this);
  }

  /**
   * Set the camera to animate, as switching the view replaces the main camera.
   * @param camera Currently active camera.
   */
  public setCamera(camera: Camera) {
    this.activeCamera = camera;
  }

  /**
   * Hide the labels while an animation runs. Only the first of several
   * overlapping animations sees the visibility the user has chosen.
   */
  private hideLabels() {
    const labelsGroup = this.scene.getObjectByName(SceneManager.LABELS_ID);
    if (this.animationsHidingLabels === 0) {
      this.labelsVisibleBefore = labelsGroup?.visible ?? true;
    }
    this.animationsHidingLabels++;
    if (labelsGroup) labelsGroup.visible = false;
  }

  /**
   * Give the labels back the visibility they had before the animations, once
   * the last running one has finished.
   */
  private restoreLabels() {
    this.animationsHidingLabels--;
    const labelsGroup = this.scene.getObjectByName(SceneManager.LABELS_ID);
    if (labelsGroup && this.animationsHidingLabels === 0) {
      labelsGroup.visible = this.labelsVisibleBefore;
    }
  }

  /**
   * Get the camera tween for animating camera to a position.
   * @param pos End position of the camera tween.
   * @param duration Duration of the tween.
   * @param easing Animation easing of the tween if any.
   * @returns Tween object of the camera animation.
   */
  public getCameraTween(
    pos: number[],
    duration: number = 1000,
    easing?: typeof Easing.Linear.None,
  ) {
    const tween = new Tween(this.activeCamera.position, this.tweenGroup).to(
      { x: pos[0], y: pos[1], z: pos[2] },
      duration,
    );

    if (easing) {
      tween.easing(easing);
    }

    return tween;
  }

  /**
   * Animate the camera through the event scene.
   * @param startPos Start position of the translation animation.
   * @param tweenDuration Duration of each tween in the translation animation.
   * @param onAnimationEnd Callback when the last animation ends.
   */
  public animateThroughEvent(
    startPos: number[],
    tweenDuration: number,
    onAnimationEnd?: () => void,
  ) {
    // Move to start
    const start = this.getCameraTween(startPos, 1000, Easing.Cubic.Out);
    // Move to position along the detector axis
    const alongAxisPosition = [0, 0, startPos[2]];
    const startXAxis = this.getCameraTween(alongAxisPosition, tweenDuration);

    const radius = 500;
    const numOfSteps = 24;
    const angle = 3 * Math.PI;
    const step = angle / numOfSteps;

    const rotationPositions = [];
    for (let i = 1; i <= numOfSteps; i++) {
      rotationPositions.push([
        radius * Math.sin(step * i), // x
        0, // y
        radius * Math.cos(step * i), // z
      ]);
    }

    // Go to origin
    const rotateStart = this.getCameraTween(
      [0, 0, radius],
      tweenDuration,
      Easing.Cubic.Out,
    );

    let rotate = rotateStart;
    const rotationTime = tweenDuration * 4;
    const singleRotationTime = rotationTime / numOfSteps;
    // Rotating around the event
    for (const pos of rotationPositions) {
      const animation = this.getCameraTween(pos, singleRotationTime);
      rotate.chain(animation);
      rotate = animation;
    }

    // Go to the end position and then back to the starting point
    const endPos = [0, 0, -startPos[2]];
    const end = this.getCameraTween(endPos, tweenDuration, Easing.Cubic.In);
    const startClone = this.getCameraTween(
      startPos,
      tweenDuration,
      Easing.Cubic.Out,
    );
    startClone.onComplete(() => onAnimationEnd?.());
    startClone.delay(500);

    start.chain(startXAxis);
    startXAxis.chain(rotateStart);
    rotate.chain(end);
    end.chain(startClone);

    start.start();
  }

  /**
   * Animate the propagation and generation of event data.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Callback when all animations have ended.
   * @param onAnimationStart Callback when the first animation starts.
   */
  public animateEvent(
    tweenDuration: number,
    onEnd?: () => void,
    onAnimationStart?: () => void,
  ) {
    // The animation hides the event data and restores it at the end. Starting
    // again before that would save the hidden state as the one to restore.
    // The callbacks still run, as callers use them to undo their own changes.
    if (this.isAnimatingEvent) {
      onAnimationStart?.();
      onEnd?.();
      return;
    }

    const eventData = this.scene.getObjectByName(SceneManager.EVENT_DATA_ID);
    if (!eventData) {
      return;
    }
    this.isAnimatingEvent = true;

    this.hideLabels();

    const extraAnimationSphereDuration = tweenDuration * 0.25;
    tweenDuration *= 0.75;

    const animationSphere = new Sphere(new Vector3(), 0);
    const objectsToAnimateWithSphere: {
      eventObject: Object3D;
      position: any;
      wasVisible: boolean;
    }[] = [];

    const allTweens = [];

    // Traverse over all event data
    eventData.traverse((eventObject: any) => {
      if (eventObject.geometry) {
        // Animation for extrapolating tracks without changing scale
        if (eventObject.name === 'Track' || eventObject.name === 'LineHit') {
          let geometryPosCount =
            eventObject.geometry?.attributes?.position?.count;

          if (geometryPosCount) {
            if (eventObject.geometry instanceof TubeGeometry) {
              geometryPosCount *= 6;
            }

            if (eventObject.geometry instanceof TracksMesh) {
              eventObject.material.progress = 0;
              const eventObjectTween = new Tween(
                eventObject.material,
                this.tweenGroup,
              ).to({ progress: 1 }, tweenDuration);
              eventObjectTween.onComplete(() => {
                eventObject.material.progress = 1;
              });
              allTweens.push(eventObjectTween);
            } else if (eventObject.geometry instanceof BufferGeometry) {
              const oldDrawRangeCount = eventObject.geometry.drawRange.count;
              eventObject.geometry.setDrawRange(0, 0);

              const eventObjectTween = new Tween(
                eventObject.geometry.drawRange,
                this.tweenGroup,
              ).to({ count: geometryPosCount }, tweenDuration);
              eventObjectTween.onComplete(() => {
                eventObject.geometry.drawRange.count = oldDrawRangeCount;
              });
              allTweens.push(eventObjectTween);
            }
          }
        }
        // Animation for Jets
        else if (eventObject.name === 'Jet') {
          const scaleTween = new Tween(
            {
              x: 0.01,
              y: 0.01,
              z: 0.01,
            },
            this.tweenGroup,
          ).to(
            {
              x: eventObject.scale.x,
              y: eventObject.scale.y,
              z: eventObject.scale.z,
            },
            tweenDuration,
          );

          scaleTween.onUpdate(
            (updatedScale: { x: number; y: number; z: number }) => {
              const previousScale = eventObject.scale.x;
              eventObject.scale.setScalar(updatedScale.x);
              if (previousScale !== 0) {
                eventObject.position
                  .divideScalar(previousScale)
                  .multiplyScalar(updatedScale.x);
              }
            },
          );
          allTweens.push(scaleTween);
        }
        // Hits and generic objects
        else {
          const hasPosition = !eventObject.position.equals(
            new Vector3(0, 0, 0),
          );

          if (!hasPosition && !eventObject.geometry?.boundingSphere) {
            eventObject.geometry?.computeBoundingSphere?.();
          }
          let position = hasPosition
            ? eventObject.position
            : (eventObject.geometry?.boundingSphere?.center ??
              eventObject.position);

          // Remember whether the object was visible before the animation
          // hid it. Objects filtered out by a cut are already invisible, and
          // must stay that way once the animation reveals the rest.
          const wasVisible = eventObject.visible;

          if (eventObject.name === 'Hit') {
            position = Array.from(
              eventObject.geometry.attributes['position'].array,
            );
            eventObject.geometry.deleteAttribute('position');
            eventObject.geometry.computeBoundingSphere();
          } else {
            eventObject.visible = false;
          }

          objectsToAnimateWithSphere.push({
            eventObject: eventObject,
            position: position,
            wasVisible: wasVisible,
          });
        }
      }
    });

    // Tween for animation sphere
    const animationSphereTween = new Tween(animationSphere, this.tweenGroup).to(
      { radius: 3000 },
      tweenDuration,
    );

    const onAnimationSphereUpdate = (updateAnimationSphere: Sphere) => {
      objectsToAnimateWithSphere.forEach((obj) => {
        if (obj.eventObject.name === 'Hit') {
          const geometry = (obj.eventObject as any).geometry;

          const hitsPositions = this.getHitsPositions(obj.position);
          const reachedHits = hitsPositions.filter((hitPosition) =>
            updateAnimationSphere.containsPoint(
              new Vector3().fromArray(hitPosition),
            ),
          );

          if (reachedHits.length > 0) {
            geometry.setAttribute(
              'position',
              new BufferAttribute(new Float32Array([...reachedHits].flat()), 3),
            );
            geometry.computeBoundingSphere();
          }
        } else if (updateAnimationSphere.containsPoint(obj.position)) {
          obj.eventObject.visible = obj.wasVisible;
        }
      });
    };

    animationSphereTween.onUpdate(onAnimationSphereUpdate);

    const animationSphereTweenClone = new Tween(
      animationSphere,
      this.tweenGroup,
    ).to({ radius: 10000 }, extraAnimationSphereDuration);
    animationSphereTweenClone.onUpdate(onAnimationSphereUpdate);

    animationSphereTween.chain(animationSphereTweenClone);

    allTweens.push(animationSphereTween);

    // onStart callback
    allTweens[0].onStart(() => onAnimationStart?.());

    // Start all tweens
    for (const tween of allTweens) {
      tween.easing(Easing.Quartic.Out).start();
    }

    // 🔥 FINAL animation end handler
    animationSphereTweenClone.onComplete(() => {
      onAnimationSphereUpdate(new Sphere(new Vector3(), Infinity));

      this.restoreLabels();

      this.isAnimatingEvent = false;
      onEnd?.();
    });
  }

  /**
   * Animate the propagation and generation of event data using clipping planes.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   * @param onAnimationStart Callback when the first animation starts.
   * @param clippingConstant Constant for the clipping planes for distance from the origin.
   */
  public animateEventWithClipping(
    tweenDuration: number,
    onEnd?: () => void,
    onAnimationStart?: () => void,
    clippingConstant: number = 11000,
  ) {
    const allEventData = this.scene.getObjectByName(SceneManager.EVENT_DATA_ID);
    if (!allEventData) {
      return;
    }

    this.hideLabels();

    // Sphere to get spherical set of clipping planes from
    const sphere = new SphereGeometry(1, 8, 8);
    // Clipping planes for animation
    const animationClipPlanes: Plane[] = [];

    // Get clipping planes from the vertices of sphere
    const position = sphere.attributes.position;
    const vertex = new Vector3();
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position as BufferAttribute, i);
      animationClipPlanes.push(new Plane(vertex.clone(), 0));
    }
    sphere.dispose();

    // Save the previous clipping setting of the renderer
    const prevLocalClipping =
      this.rendererManager.getMainRenderer().localClippingEnabled;
    if (!prevLocalClipping) {
      this.rendererManager.setLocalClippingEnabled(true);
    }

    // Apply clipping planes to all the event data objects' material
    allEventData.traverse((eventObject: any) => {
      if (eventObject.geometry && eventObject.material) {
        eventObject.material.clippingPlanes = animationClipPlanes;
      }
    });

    const allTweens = [];
    // Create tweens for the animation clipping planes
    for (const animationClipPlane of animationClipPlanes) {
      animationClipPlane.constant = 0;
      const tween = new Tween(animationClipPlane, this.tweenGroup).to(
        { constant: clippingConstant },
        tweenDuration,
      );
      allTweens.push(tween);
    }

    allTweens[0].onStart(() => onAnimationStart?.());

    // Start all the tweens
    for (const tween of allTweens) {
      tween.start();
    }

    allTweens[allTweens.length - 1].onComplete(() => {
      // Revert local clipping of the renderer
      if (!prevLocalClipping) {
        this.rendererManager.getMainRenderer().localClippingEnabled =
          prevLocalClipping /* false */;
      }

      // Remove the applied clipping planes from the event data objects
      allEventData.traverse((eventObject: any) => {
        if (eventObject.geometry && eventObject.material) {
          eventObject.material.clippingPlanes = null;
        }
      });

      this.restoreLabels();

      onEnd?.();
    });
  }

  /**
   * Animate the collision of two particles.
   * @param tweenDuration Duration of the particle collision animation tween.
   * @param particleSize Size of the particles.
   * @param distanceFromOrigin Distance of the particles (along z-axes) from the origin.
   * @param particleColor Color of the particles.
   * @param onEnd Callback to call when the particle collision ends.
   */
  public collideParticles(
    tweenDuration: number,
    particleSize: number = 10,
    distanceFromOrigin: number = 5000,
    particleColor: Color = new Color(0xffffff),
    onEnd?: () => void,
  ) {
    const particleGeometry = new SphereGeometry(particleSize, 32, 32);
    const particleMaterial = new MeshBasicMaterial({
      color: particleColor,
      transparent: true,
      opacity: 0,
    });

    const particle1 = new Mesh(particleGeometry, particleMaterial);
    const particle2 = particle1.clone() as Mesh;

    particle1.position.setZ(distanceFromOrigin);
    particle2.position.setZ(-distanceFromOrigin);

    const particles = [particle1, particle2];

    // The event data is scaled down in XR, and the particles have to be too
    const holder = new Group();
    const eventData = this.scene.getObjectByName(SceneManager.EVENT_DATA_ID);
    if (eventData) holder.scale.copy(eventData.scale);
    holder.add(...particles);
    this.scene.add(holder);

    const particleTweens = [];

    for (const particle of particles) {
      new Tween(particle.material, this.tweenGroup)
        .to(
          {
            opacity: 1,
          },
          300,
        )
        .start();

      const particleToOrigin = new Tween(particle.position, this.tweenGroup)
        .to(
          {
            z: 0,
          },
          tweenDuration,
        )
        .start();

      particleTweens.push(particleToOrigin);
    }

    particleTweens[0].onComplete(() => {
      this.scene.remove(holder);
      particleGeometry.dispose();
      particleMaterial.dispose();
      onEnd?.();
    });
  }

  /**
   * Animate the propagation and generation of event data with particle collison.
   * @param animationFunction Animation function to call after collision.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   */
  public animateWithCollision(
    animationFunction: (
      tweenDuration: number,
      onEnd?: () => void,
      onAnimationStart?: () => void,
    ) => void,
    tweenDuration: number,
    onEnd?: () => void,
  ) {
    const allEventData = this.scene.getObjectByName(SceneManager.EVENT_DATA_ID);
    if (!allEventData) {
      onEnd?.();
      return;
    }
    // Get the color of the first track to use for colliding particles
    const track = allEventData.getObjectByName('Track');
    let trackColor: Color;
    if (track instanceof Group) {
      trackColor = (track.children[0] as any)?.material?.color;
    } else {
      trackColor = (track as any)?.material.color;
    }

    // Hide event data to show particles collision
    if (allEventData) {
      allEventData.visible = false;
    }

    this.collideParticles(1500, 30, 5000, trackColor, () => {
      animationFunction(tweenDuration, onEnd, () => {
        if (allEventData) {
          allEventData.visible = true;
        }
      });
    });
  }

  /**
   * Animate the propagation and generation of event data with particle collison.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   */
  public animateEventWithCollision(tweenDuration: number, onEnd?: () => void) {
    this.animateWithCollision(this.animateEvent, tweenDuration, onEnd);
  }

  /**
   * Animate the propagation and generation of event data
   * using clipping planes after particle collison.
   * @param tweenDuration Duration of the animation tween.
   * @param onEnd Function to call when all animations have ended.
   */
  public animateClippingWithCollision(
    tweenDuration: number,
    onEnd?: () => void,
  ) {
    this.animateWithCollision(
      this.animateEventWithClipping,
      tweenDuration,
      onEnd,
    );
  }

  /**
   * Get the positions of hits in a multidimensional array
   * from a single dimensional array.
   * @param positions Positions of hits in a single dimensional array.
   * @returns Positions of hits in a multidimensional array.
   */
  private getHitsPositions(positions: number[]): number[][] {
    const hitsPositions: number[][] = [];
    for (let i = 0; i < positions.length; i += 3) {
      hitsPositions.push(positions.slice(i, i + 3));
    }
    return hitsPositions;
  }

  /**
   * Animate scene by animating camera through the scene and animating event collision.
   * @param animationPreset Preset for animation including positions to go through and
   * event collision animation options.
   * @param onEnd Function to call when the animation ends.
   */
  public animatePreset(
    animationPreset: AnimationPreset,
    onEnd?: () => void,
    controlsTarget?: Vector3,
  ) {
    const { positions, animateEventAfterInterval, collisionDuration } =
      animationPreset;

    this.hideLabels();

    if (animateEventAfterInterval && collisionDuration) {
      // Will be made visible after collision animation ends.
      const object = this.scene.getObjectByName(SceneManager.EVENT_DATA_ID);
      if (object) {
        object.visible = false;
      }
      setTimeout(() => {
        this.animateEventWithCollision(collisionDuration);
      }, animateEventAfterInterval);
    }

    const createStepTween = (step: AnimationPreset['positions'][number]) => {
      const duration = step.duration ?? 2000;
      const tween = this.getCameraTween(step.position, duration, step.easing);
      if (step.target || step.zoom !== undefined) {
        const targetStart = controlsTarget?.clone();
        const cameraWithZoom = this.activeCamera as Camera & {
          zoom?: number;
          updateProjectionMatrix?: () => void;
        };
        const zoomStart = cameraWithZoom.zoom;
        tween.onStart(() => {
          if (targetStart && controlsTarget) {
            targetStart.copy(controlsTarget);
          }
        });
        tween.onUpdate((_obj, elapsed) => {
          if (step.target && controlsTarget && targetStart) {
            controlsTarget.set(
              targetStart.x + (step.target[0] - targetStart.x) * elapsed,
              targetStart.y + (step.target[1] - targetStart.y) * elapsed,
              targetStart.z + (step.target[2] - targetStart.z) * elapsed,
            );
          }
          if (
            step.zoom !== undefined &&
            typeof zoomStart === 'number' &&
            typeof cameraWithZoom.zoom === 'number'
          ) {
            cameraWithZoom.zoom = zoomStart + (step.zoom - zoomStart) * elapsed;
            cameraWithZoom.updateProjectionMatrix?.();
          }
        });
      }
      return tween;
    };

    const firstTween = createStepTween(positions[0]);

    let previousTween = firstTween;
    positions.slice(1).forEach((step) => {
      const tween = createStepTween(step);
      previousTween.chain(tween);
      previousTween = tween;
    });

    previousTween.onComplete(() => {
      this.restoreLabels();

      onEnd?.(); // Call original callback
    });

    firstTween.start();
  }
}
