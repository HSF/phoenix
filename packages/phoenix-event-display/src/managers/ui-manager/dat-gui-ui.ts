import { GUI, GUIController } from 'dat.gui';
import {
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshPhongMaterial,
  Object3D,
} from 'three';
import { ThreeManager } from '../three-manager/index';
import { SceneManager } from '../three-manager/scene-manager';
import { Cut } from '../../lib/models/cut.model';
import type { PhoenixUI } from './phoenix-ui';
import { findCollection } from '../../helpers/event-data-collection';

/**
 * A wrapper class for dat.GUI menu to perform UI related operations.
 */
export class DatGUIMenuUI implements PhoenixUI<GUI> {
  /** Manager for managing functions of the three.js scene. */
  private sceneManager: SceneManager;
  /** dat.GUI menu. */
  private gui: GUI;
  /** Options for the dat.GUI menu. */
  private guiParameters: { [key: string]: any } = {
    rotate: undefined,
    axis: undefined,
    lowRes: undefined,
    eventData: undefined,
    geometries: { show: true, wireframe: false },
    labels: undefined,
  };
  /** dat.GUI menu folder containing geometries data. */
  private geomFolder: GUI;
  /** dat.GUI menu folder containing restored geometries. */
  private restoreFolder: GUI;
  /** List of geometries that have been removed and can be restored. */
  private removedGeometries: {
    object: Object3D;
    menuSubfolder?: string;
    parent3D?: Object3D;
  }[] = [];
  /** dat.GUI menu folder containing event related data. */
  private eventFolder: GUI;
  /** dat.GUI menu folder containing labels. */
  private labelsFolder: GUI;
  /** Callback fired when UI state / visibility / cuts change. */
  public onStateChange?: () => void;

  /** Max changeable position of an object along the x-axis. */
  private maxPositionX = 4000;
  /** Max changeable position of an object along the y-axis. */
  private maxPositionY = 4000;
  /** Max changeable position of an object along the z-axis. */
  private maxPositionZ = 4000;

  /**
   * Create dat.GUI menu UI with different controls related to detector geometry and event data.
   * @param elementId ID of the wrapper element.
   * @param three The three manager for managing three.js related operations.
   */
  constructor(
    elementId: string = 'eventDisplay',
    private three: ThreeManager,
  ) {
    this.gui = new GUI();
    this.gui.domElement.id = 'gui';
    this.gui.domElement.style.cssText =
      'position: absolute; right: 0; top: 2rem; z-index: 11;';
    const canvas = document.getElementById(elementId) ?? document.body;
    canvas.appendChild(this.gui.domElement);
    // this.geomFolder = null;
    // this.eventFolder = null;
    // this.labelsFolder = null;

    this.sceneManager = three.getSceneManager();
  }

  /**
   * Clear the menu by removing all folders.
   */
  public clear() {
    const gui = document.getElementById('gui');
    if (gui != null) {
      gui.remove();
    }
    this.removedGeometries = [];
    this.restoreFolder = undefined;
  }

  /**
   * Add geometry (detector geometry) folder to the menu.
   */
  public addGeometryFolder() {
    if (this.geomFolder == null) {
      this.geomFolder = this.gui.addFolder(SceneManager.GEOMETRIES_ID);
    }
    this.guiParameters.geometries = { show: true, wireframe: false };
    // A boolean toggle for showing/hiding the geometries is added to the 'Geometry' folder.
    // const showGeometriesMenu = this.geomFolder
    //   .add(this.guiParameters.geometries, 'show')
    //   .name('Show')
    //   .listen();
    const tmp1 = this.geomFolder;
    const tmp2 = tmp1.add(this.guiParameters.geometries, 'show');
    const showGeometriesMenu = tmp2.name('Show').listen();
    showGeometriesMenu.onChange((value) => {
      this.sceneManager.objectVisibility(
        this.sceneManager.getObjectByName(SceneManager.GEOMETRIES_ID),
        value,
      );
    });
    // A boolean toggle for enabling/disabling the geometries' wireframing.
    const wireframeGeometriesMenu = this.geomFolder
      .add(this.guiParameters.geometries, 'wireframe')
      .name('Wireframe')
      .listen();
    wireframeGeometriesMenu.onChange((value) => {
      this.sceneManager.wireframeGeometries(value);
    });
  }

  /**
   * Add geometry to the menu's geometry folder and set up its configurable options.
   * @param object Object to add to the UI menu.
   * @param _menuSubfolder Subfolder in the menu to add the geometry to. Example `Folder > Subfolder`.
   */
  public addGeometry(object: Object3D, _menuSubfolder?: string) {
    const { name, material, visible } = object as Mesh<
      BufferGeometry,
      MeshPhongMaterial
    >;
    const color = material?.color;

    // A new folder for the object is added to the 'Geometry' folder
    this.guiParameters[name] = {
      show: visible,
      slice: object.userData?.clippingEnabled !== false,
      color: color ?? '#000000',
      x: 0,
      y: 0,
      z: 0,
      detectorOpacity: 1.0,
      remove: this.removeOBJ(object, _menuSubfolder),
      scale: 1,
    };

    const objFolder = this.geomFolder.addFolder(name);
    // A color picker is added to the object's folder
    const colorMenu = objFolder
      .addColor(this.guiParameters[name], 'color')
      .name('Color');
    colorMenu.onChange((value) =>
      this.sceneManager.changeObjectColor(object, value),
    );

    const opacity = objFolder
      .add(this.guiParameters[name], 'detectorOpacity', 0.0, 1.0)
      .name('Opacity');
    opacity.onFinishChange((newValue) =>
      this.sceneManager.setGeometryOpacity(object as Mesh, newValue),
    );

    // A boolean toggle for showing/hiding the object is added to its folder
    const showMenu = objFolder
      .add(this.guiParameters[name], 'show')
      .name('Show')
      .listen();
    showMenu.onChange((value) =>
      this.sceneManager.objectVisibility(object, value),
    );

    // A boolean toggle for including/excluding the object from slicing (clipping)
    const sliceMenu = objFolder
      .add(this.guiParameters[name], 'slice')
      .name('Slice')
      .listen();
    sliceMenu.onChange((value) =>
      this.three.setGeometryClipping(object, value),
    );
    // Scale slider
    const scaleMenu = objFolder
      .add(this.guiParameters[name], 'scale', 0, 1000)
      .name('Scale');
    scaleMenu.onChange((value) => {
      this.sceneManager.scaleObject(object, value);
    });
    // Controls for positioning.
    // const position = this.three.getObjectPosition(name);
    objFolder
      .add(this.guiParameters[name], 'x', -this.maxPositionX, this.maxPositionX)
      .name('X')
      .onChange((value) =>
        this.sceneManager.getObjectPosition(name).setX(value),
      );
    objFolder
      .add(this.guiParameters[name], 'y', -this.maxPositionY, this.maxPositionY)
      .name('Y')
      .onChange((value) =>
        this.sceneManager.getObjectPosition(name).setY(value),
      );
    objFolder
      .add(this.guiParameters[name], 'z', -this.maxPositionZ, this.maxPositionZ)
      .name('Z')
      .onChange((value) =>
        this.sceneManager.getObjectPosition(name).setZ(value),
      );
    // Controls for deleting the obj
    objFolder.add(this.guiParameters[name], 'remove').name('Remove');
  }

  /**
   * Remove object from the dat.GUI menu and track for restoration.
   * @param object Geometry object to be removed.
   * @param menuSubfolder Subfolder in the menu to add the geometry to.
   */
  private removeOBJ(object: Object3D, menuSubfolder?: string) {
    return () => {
      const parent3D = object.parent;
      const folder = this.geomFolder.__folders[object.name];
      if (folder) {
        this.geomFolder.removeFolder(folder);
      }
      this.sceneManager.removeGeometry(object);
      this.removedGeometries.push({ object, menuSubfolder, parent3D });
      this.updateRemovedGeometriesFolder();
    };
  }

  /**
   * Update the removed geometries folder in the dat.GUI menu.
   */
  private updateRemovedGeometriesFolder() {
    if (this.restoreFolder) {
      this.geomFolder.removeFolder(this.restoreFolder);
      this.restoreFolder = undefined;
    }
    if (this.removedGeometries.length === 0) {
      return;
    }
    this.restoreFolder = this.geomFolder.addFolder('Removed Geometries');
    for (const item of this.removedGeometries) {
      this.restoreFolder
        .add(
          {
            restore: () => {
              this.restoreGeometry(item.object);
            },
          },
          'restore',
        )
        .name(`Restore ${item.object.name || 'Geometry'}`);
    }
  }

  /**
   * Restore a previously removed geometry to the scene and the dat.GUI menu.
   * @param object Geometry object to restore.
   */
  public restoreGeometry(object: Object3D) {
    const index = this.removedGeometries.findIndex((g) => g.object === object);
    if (index === -1) {
      return;
    }
    const [removed] = this.removedGeometries.splice(index, 1);
    const { menuSubfolder, parent3D } = removed;
    if (parent3D && parent3D.parent) {
      parent3D.add(object);
    } else {
      const geometries = this.sceneManager?.getGeometries?.() as Group;
      if (geometries?.add) {
        geometries.add(object);
      }
    }
    object.visible = true;
    this.addGeometry(object, menuSubfolder);
    this.updateRemovedGeometriesFolder();
  }

  /**
   * Add event data folder with functions for event data toggles like show/hide and depthTest.
   */
  public addEventDataFolder() {
    // If there is already an event data folder it is deleted and we create a new one.
    if (this.eventFolder) {
      this.gui?.removeFolder(this.eventFolder);
    }

    // A new folder for the Event Data is added to the GUI.
    this.eventFolder = this.gui.addFolder('Event Data');
    this.guiParameters.eventData = { show: true, depthTest: true };
    // A boolean toggle for showing/hiding the event data is added to the 'Event Data' folder.
    const menu = this.eventFolder
      .add(this.guiParameters.eventData, 'show')
      .name('Show')
      .listen();
    menu.onChange((value) =>
      this.sceneManager.groupVisibility(SceneManager.EVENT_DATA_ID, value),
    );

    // A boolean toggle for enabling/disabling depthTest of event data.
    const depthTestMenu = this.eventFolder
      .add(this.guiParameters.eventData, 'depthTest')
      .name('Depth Test')
      .listen();
    depthTestMenu.onChange((value) => this.three.eventDataDepthTest(value));
  }

  /**
   * Add folder for event data type like tracks or hits to the menu.
   * @param typeName Name of the type of event data.
   */
  public addEventDataTypeFolder(typeName: string): void {
    const typeFolder = this.eventFolder.addFolder(typeName);
    this.guiParameters.eventData[typeName] = true;
    const menu = typeFolder
      .add(this.guiParameters.eventData, typeName)
      .name('Show')
      .listen();
    menu.onChange((value) => {
      this.sceneManager.objectVisibility(
        this.sceneManager
          .getObjectByName(SceneManager.EVENT_DATA_ID)
          .getObjectByName(typeName) as Object3D,
        value,
      );
      this.onStateChange?.();
    });
  }

  /**
   * Add collection folder and its configurable options to the event data type (tracks, hits etc.) folder.
   * @param eventDataType Name of the event data type.
   * @param collectionName Name of the collection to be added in the type of event data (tracks, hits etc.).
   * @param cuts Cuts to the collection of event data that are to be made configurable to filter event data.
   * @param collectionColor Default color of the collection.
   */
  public addCollection(
    eventDataType: string,
    collectionName: string,
    cuts?: Cut[],
    collectionColor?: Color,
  ) {
    const typeFolder = this.eventFolder.__folders[eventDataType];
    if (!typeFolder) {
      return;
    }

    const cutControllers: GUIController[] = [];

    // A new folder for the collection is added to the 'Event Data' folder
    this.guiParameters[collectionName] = {
      show: true,
      color: 0x000000,
      extendTracks: false,
      extendRadius: 1500,
      lineWidthScale: 1,
      randomColor: () =>
        this.three.getColorManager().collectionColorRandom(collectionName),
      resetCut: () => {
        if (cuts) {
          for (const cut of cuts) {
            cut.reset();
          }
          for (const controller of cutControllers) {
            controller.updateDisplay();
          }
        }
        this.sceneManager.groupVisibility(
          collectionName,
          true,
          SceneManager.EVENT_DATA_ID,
        );
        if (cuts) {
          this.sceneManager.collectionFilter(collectionName, cuts);
        }
        this.onStateChange?.();
      },
    };
    const collFolder = typeFolder.addFolder(collectionName);

    // A boolean toggle for showing/hiding the collection is added to its folder
    const showMenu = collFolder
      .add(this.guiParameters[collectionName], 'show')
      .name('Show')
      .listen();
    showMenu.onChange((value) => {
      const collectionObject = findCollection(
        this.sceneManager.getObjectByName(SceneManager.EVENT_DATA_ID),
        collectionName,
      );
      if (collectionObject)
        this.sceneManager.objectVisibility(collectionObject, value);
      this.onStateChange?.();
    });

    // A color picker is added to the collection's folder
    const colorMenu = collFolder
      .addColor(this.guiParameters[collectionName], 'color')
      .name('Color');
    colorMenu.onChange((value) =>
      this.three.getColorManager().collectionColor(collectionName, value),
    );
    if (collectionColor) {
      colorMenu.setValue(collectionColor.getHex());
    }
    // Option to optionally extend measured tracks to a radius
    collFolder
      .add(this.guiParameters[collectionName], 'extendTracks')
      .name('Extend to radius')
      .onChange((value: boolean) => {
        const radius = this.guiParameters[collectionName].extendRadius;
        this.three.extendCollectionTracks(collectionName, radius, value);
      });
    collFolder
      .add(this.guiParameters[collectionName], 'extendRadius', 100, 5000)
      .name('Radius')
      .onFinishChange((value: number) => {
        const enabled = this.guiParameters[collectionName].extendTracks;
        if (enabled) {
          this.three.extendCollectionTracks(collectionName, value, true);
        }
      });
    if (eventDataType === 'Tracks') {
      // Option to scale the line width of the tracks
      collFolder
        .add(this.guiParameters[collectionName], 'lineWidthScale', 0.1, 10, 0.1)
        .name('Line width scale')
        .onChange((value: number) =>
          this.three.setCollectionLineWidthScale(collectionName, value),
        );
    }
    collFolder
      .add(this.guiParameters[collectionName], 'randomColor')
      .name('Random Color');

    // Cuts menu
    if (cuts) {
      const cutsFolder = collFolder.addFolder('Cuts');
      cutsFolder
        .add(this.guiParameters[collectionName], 'resetCut')
        .name('Reset cuts');

      for (const cut of cuts) {
        const minCut = cutsFolder
          .add(cut, 'minValue', cut.minValue, cut.maxValue)
          .name('min ' + cut.field);
        minCut.onChange((value) => {
          cut.minValue = value;
          this.sceneManager.collectionFilter(collectionName, cuts);
          this.onStateChange?.();
        });
        const maxCut = cutsFolder
          .add(cut, 'maxValue', cut.minValue, cut.maxValue)
          .name('max ' + cut.field);
        maxCut.onChange((value) => {
          cut.maxValue = value;
          this.sceneManager.collectionFilter(collectionName, cuts);
          this.onStateChange?.();
        });
        cutControllers.push(minCut, maxCut);
      }
    }
  }

  /**
   * Add labels folder to the menu.
   * @param configFunctions Functions to attach to the labels folder configuration.
   */
  public addLabelsFolder(configFunctions: any) {
    if (this.labelsFolder != null) {
      return;
    }

    const {
      onToggle,
      onSizeChange,
      onColorChange,
      onSaveLabels,
      onLoadLabels,
    } = configFunctions;

    this.labelsFolder = this.gui.addFolder(SceneManager.LABELS_ID);

    this.guiParameters.labels = {
      show: true,
      size: 1,
      color: '#a8a8a8',
      saveLabels: onSaveLabels,
      loadLabels: onLoadLabels,
    };

    const showMenu = this.labelsFolder
      .add(this.guiParameters.labels, 'show')
      .name('Show')
      .listen();
    showMenu.onChange(onToggle);

    const labelsSizeMenu = this.labelsFolder
      .add(this.guiParameters.labels, 'size', 0, 10)
      .name('Size');
    labelsSizeMenu.onFinishChange(onSizeChange);

    const colorMenu = this.labelsFolder
      .addColor(this.guiParameters.labels, 'color')
      .name('Color');
    colorMenu.onChange(onColorChange);

    this.labelsFolder
      .add(this.guiParameters.labels, 'saveLabels')
      .name('Save Labels');
    this.labelsFolder
      .add(this.guiParameters.labels, 'loadLabels')
      .name('Load Labels');
  }

  /**
   * Add folder for configuration of label.
   * @param labelId Unique ID of the label.
   * @param onRemoveLabel Function called when label is removed.
   */
  public addLabel(labelId: string, onRemoveLabel?: () => void) {
    this.guiParameters[labelId] = {
      show: true,
      color: 0xafafaf,
    };

    const labelItem = this.labelsFolder.addFolder(labelId);

    const visibilityToggle = labelItem
      .add(this.guiParameters[labelId], 'show')
      .name('Show')
      .listen();
    visibilityToggle.onChange((value) => {
      const labelObject = this.sceneManager
        .getObjectByName(SceneManager.LABELS_ID)
        .getObjectByName(labelId);
      if (labelObject) this.sceneManager.objectVisibility(labelObject, value);
    });

    const colorMenu = labelItem
      .addColor(this.guiParameters[labelId], 'color')
      .name('Çolor');
    colorMenu.onChange((color) =>
      this.sceneManager.changeObjectColor(
        this.sceneManager.getObjectByName(labelId),
        color,
      ),
    );

    this.guiParameters[labelId]['removeLabel'] = () => {
      onRemoveLabel?.();
      this.removeLabel(labelId, labelItem);
    };
    labelItem.add(this.guiParameters[labelId], 'removeLabel').name('Remove');
  }

  /**
   * Remove label from the menu and scene if it exists.
   * @param labelId A unique label ID string.
   * @param labelFolderReference Reference to the label folder.
   */
  public removeLabel(labelId: string, labelItemFolder?: GUI) {
    if (!labelItemFolder) {
      labelItemFolder = this.labelsFolder.__folders[labelId];
    }

    if (labelItemFolder) {
      this.labelsFolder.removeFolder(labelItemFolder);
    }
  }

  /**
   * Get the folder of the event data type.
   * @param typeName Name of the event data type.
   * @returns Folder of the event data type.
   */
  public getEventDataTypeFolder(typeName: string): GUI {
    return this.eventFolder.__folders[typeName];
  }
}
