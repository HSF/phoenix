# User manual

* [Getting started](#getting-started)
  * [The demo grid](#the-demo-grid)
  * [The Phoenix standard UI](#the-phoenix-standard-ui)
  * [The Phoenix menu](#the-phoenix-menu)
  * [The Phoenix iconbar](#the-phoenix-iconbar)
    * [Collections info panel](#collections-info-panel)
  * [Keyboard controls](#keyboard-controls)
  * [AR/VR mode](#arvr-mode)
  * [Event display state](#event-display-state)
  * [Labels](#labels)
  * [URL options](#url-options)
* [Using Phoenix with your own data](#using-phoenix-with-your-own-data)
  * [Geometry Data](#geometry-data)

## Getting started

### The demo grid

When you first open the Phoenix [demo](https://hepsoftwarefoundation.org/phoenix) (see the developer [instructions](developers/README.md) for how to check it out and run locally) you will see a grid of Phoenix demos:

  * **Playground** : a blank canvas where you can load 3D objects, move them around and generally experiment with Phoenix
  * **Geometry display** : a simple demo of generating geometry procedurally/programmatically with Phoenix
  * **ATLAS** : the ATLAS experiment demo. Here you can load `Phoenix JSON` or `JiveXML` event data files, and visualise physics objects such as Jets, Tracks, Calo cells etc within the ATLAS geometry.
  * **LHCb** : the LHCb experiment demo shows a detailed view of the LHCb geometry, as well as tracks passing through it.
  * **CMS** : the CMS experiment demo. Here you select from various event data files, and visualise physics objects such as Jets, Tracks, Calo cells etc within the CMS geometry. One special feature of the CMS demo is the visualisation of Muon Chambers.
  * **TrackML** : this shows the imaginary detector created for the TrackML [challenges](https://www.kaggle.com/c/trackml-particle-identification).
  
### The Phoenix standard UI

Since Phoenix is configurable, it is not guaranteed that all demos/implementations will look the same, but a typical Phoenix view is shown below:

![Main view of Phoenix](images/phoenix-main-view.png "Main View of Phoenix")

In the centre, you see the 3D view of the experiment and event data.

Around it, you have:

1. The (configurable) experiment logo and event data
2. The Phoenix logo (which is also a link back to the demo grid)
3. The Phoenix menu (see below for more details)
4. The Phoenix iconbar (see below for more details)
5. The frames-per-second (FPS) graph

In general the Phoenix menu is used to determine what geometry and event data is shown (and how), whilst the iconbar determines how you interact with the geometry and event data.

### The Phoenix menu

All items in the Phoenix menu have the same basic layout:

![Phoenix menu item](images/phoenix-menu-item.png "Phoenix menu item")

From left-to-right:

  * A slider, which determines if the item (or the sub-items beneath it) is visible
  * The name of the item
  * A gear icon, to open the options for this item
  * And an arrow to open/collapse sub items.

As an example of options, here is an expanded geometry view:

![Phoenix geometry menu item](images/phoenix-menu-geometry.png "Phoenix geometry menu item")

you can see that we can change the opacity and colour of the geometry item.

Another example of options: here is an expanded event data view, showing how you can apply cuts to track collections:

![Phoenix event menu item](images/phoenix-menu-item-event-options.png "Phoenix event menu item")

Another important point: clicking on the gear icon at the very top allows you to save/load the menu configuration.

![Phoenix menu options](images/phoenix-menu-main-options.png "Main options of the Phoenix menu")

### The Phoenix iconbar

At the bottom of the main view you have the Phoenix iconbar (which can be shown/hidden by clicking on the arrow on top):

![Phoenix iconbar](images/phoenix-icon-bar.png "Phoenix icon bar")

From left to right, you can access the following functions:

   * **Zoom** : the plus/minus icons allow you to zoom in and out, respectively
   * **View options and Tools** : clicking on this will allow you to access some preset views, and to view/hide the axes
   * **Auto rotate** : clicking on this will set the camera orbiting the origin
   * **Dark/light theme** : switches between dark and light themes
   * **Geometry clipping** : allows you to 'slice' away parts of the geometry in order to view the event data/geometry inside
   * **Orthographic/perspective view** : allows you to switch between different view modes
   * **Overlay** : enables/disables the view overlay (a separate overlaid view of the detector)
   * **Object selection** : once enabled, a new window will pop up which will display information about selected objects
   * **Info panel** : shows a window displaying relevant information from Phoenix (for example, about events opened)
   * **Collision animation** : starts a simple animation, simulating a collision and subsequent event data appearing
   * **Preset animations** : shows a list of preset animations that can be triggered by clicking on the preset
   * **Collection information** : displays a panel showing textual information about the event data collections (see below)
   * **Performance mode** : clicking on this will turn on performance mode which makes Phoenix faster but decreases quality
   * **VR mode** : will make Phoenix enter Virtual Reality (VR) mode
   * **AR mode** : will make Phoenix enter Augmented Reality (AR) mode
   * **Screenshot mode** : will enter screenshot mode by hiding all overlays
   * **Import/export** : allows you to load new event data, or detector geometry (depending on configuration)
   * **Create shareable link** : opens a dialog for creating a shareable link/URL to the experiment
   * **Browse events** : [optional] if setup on the server, you can browse a specified directory for example events. 

The AR and VR mode will only be available if your device (or headset) supports AR or VR.

#### Collections info panel

![Phoenix collections info](images/phoenix-collections-info-pane.png "Phoenix collections info")

This displays some more details about the various collections. And under the **Selection** column are two icons, which allow you to either zoom the camera to the object, or to select (and highlight) it.

### Keyboard controls

Phoenix supports the following keyboard shortcuts:

| Shortcut | Action |
| --- | --- |
| `Shift + ←` / `Shift + →` | Previous / next event |
| `Shift + S` | Toggle session recording |
| `Shift + R` | Toggle auto-rotate |
| `Shift + +` / `Shift + -` | Zoom in / out |
| `Shift + V` | Switch perspective / orthographic view |
| `Shift + C` | Toggle clipping |
| `Shift + T` | Toggle dark / light theme |
| `Shift + 1`–`9` | Switch to preset views (if the experiment defines them) |

You can also view shortcuts inside the app via the **Shortcuts** button in the Phoenix menu.

### AR/VR mode

Phoenix relies on the WebXR functionality of [three.js](https://threejs.org), so before trying it in Phoenix, it would be a good idea to test the VR/AR demos there.

**VR:** Currently the VR has been tested on the following devices:

   * Android smartphones
   * Oculus Quest (make sure you use the Oculus browser - Firefox reality is currently unusably slow)
   * Oculus Rift S (as of writing, the best option seems to be to use google Chrome canary i.e. beta)

**AR:** On Android you will need the latest version of Chrome. On iOS, you will need to use the [WebXR Viewer from Mozilla](https://apps.apple.com/us/app/webxr-viewer/id1295998056) to make AR work.\
Make sure your device supports AR and is listed here: <https://developers.google.com/ar/devices>

The situation here is rapidly changing, so please let us know if this is out-of-date. Also please note that some features of Phoenix need to be disabled in VR, and it is currently very much a work in progress (help is very much welcomed!).

### Event display state

Phoenix keeps track of the event display state which can be saved as a JSON file and loaded later either from the Phoenix menu or through the URL.

The state includes:

   * Phoenix menu configuration
   * Geometry clipping
   * Camera position

The "Save state" and "Load state" buttons are in the options of top level Phoenix menu node.

![Event display state](images/phoenix-event-display-state.png "Event display state")

### Labels

Labels can be added to individual physics objects from the collections info panel. The configurable options for each label are in the Phoenix menu.

You can also save the added labels in a JSON file from the options of "Labels" Phoenix menu node and load them later.

![Phoenix labels](images/phoenix-labels.png "Phoenix labels")

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Shift + F` | Toggle fullscreen mode |
| `Shift + R` | Toggle auto-rotate |
| `Shift + T` | Toggle dark / light theme |

You can also view all shortcuts inside the app via the **Shortcuts** button in the Phoenix menu.

### URL options

Some options can be passed to the event display through the URL parameters. They are passed through the URL like this:

```
http://localhost:4200/#/atlas?<option_1>=<option_1_value>&<option_2>=<option_2_value>
```

Available options are:

   * **file** : path or URL to the event data file you want to load (requires `type` option, except for `.zip` and `.phnxzip` files)
   * **type** : type of the event data file (`json`, `jivexml` or `zip`)
   * **config** : path or URL to the config or state file (this is the JSON file you get when you save state from the Phoenix menu)
   * **hideWidgets** : hide all overlay widgets including Phoenix menu and iconbar
   * **xrKiosk** : start the AR/VR mode with only a few big buttons on the ground next to the detector
   * **xrPreview** : show the user interface of the AR/VR mode in the normal view, to try it out without an AR/VR device

For example, event from a JSON event data file served through `/assets/event_data/data.json` can be loaded through the following URL:

```
http://localhost:4200/#/atlas?file=assets/event_data/data.json&type=json
```

If the event file, the config file or a session replay from the URL cannot be loaded, Phoenix shows an error notification with the reason. A page that embeds Phoenix can react to the same error by listening to the `load-error` event (`LOAD_ERROR_EVENT`) with `eventDisplay.on('load-error', ({ source, url, reason }) => ...)`. `source` is `event`, `config` or `session`.

## Using Phoenix with your own data

For details on the Phoenix event data format, including all supported object types and their attributes, please see [Phoenix Event Data Format](developers/event_data_format.md)

### Geometry Data

Phoenix currently supports loading `.obj`, `.gltf`, `.root`, `.json.gz` and `.json` files containing 3D objects.

#### Usage of GLTF files

[GLTF](https://www.khronos.org/registry/glTF/) defines a language to define 3D scenes as well as the corresponding file formats for storing the data (.gltf or .glb file extensions). Phoenix is able to load GLTF files and display them, but it also uses a couple of extensions that will be described in the following lines.

##### Load a glTF file in Playground

1. On the Phoenix demo page, click **Show** on the **Playground** card.
2. In the bottom toolbar, click **Import and export options**.
3. Under **Geometries**, click **Load .gltf/.glb** and select your file.
4. Close the dialog and expand **Detector** in the Phoenix menu to show or hide the imported parts.

To try this with `LHCb.gltf`, use the light LHCb example from the ROOT-to-glTF exporter linked in the [geometry conversion guide](developers/convert-gdml-to-gltf.md).

##### Phoenix menu definition in GLTF

GLTF files can have several scenes. Phoenix will display all of them at once, but it will create one menu item per scene so that they can be made visible/invisible independently. The menu item will simply use the name of the scene. If this name contains one or more ' > ' sequence(s) this will be interpreted as the separator between different levels of the menu. Hence scene 'A > B > C' will have name C and be located in submenu B of menu entry A

GLTF scenes can also have extra data attached to them, in a dictionnary called `extras` attached to the scene object. 2 entries of that dictionnary will be interpreted by phoenix :
* if a`visible` entry exists with boolean value, phoenix will interpret is as the initial visibility of that scene. By default scenes are visible
* if an `opacity` entry exist with floating point value within [0, 1], phoenix will interpret is as the opacity of that scene. By default opacity is 1
