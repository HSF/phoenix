# Running with XR support

Running Phoenix with XR support requires SSL/HTTPS to be enabled. There is a script to run the Phoenix application with SSL.

Just navigate to `packages/phoenix-ng` in the terminal and use this command:

```sh
yarn start:ssl
```

Now navigate to `https://localhost:4200` (notice the **https**) in your browser and you should have SSL enabled.\
**NOTE:** You may see a "Security Risk" warning that you will need to accept.

## Debugging XR in the browser

Check out the [WebXR API Emulator extension](https://github.com/MozillaReality/WebXR-emulator-extension#how-to-use) to test and debug XR directly in the browser.

The [Immersive Web Emulator](https://github.com/meta-quest/immersive-web-emulator) extension emulates a Quest headset with its controllers, which is the closest to the real thing without a headset.

## The user interface in XR

In VR and AR the web page is not visible, and with it neither are the Phoenix menu and the bar at the bottom. Phoenix shows a user interface inside the 3D scene instead:

* a **toolbar** which stands in for the bottom bar: previous and next event, menu, animate event, rotate (turns the detector and the event around slowly, to see all sides of them; outside of a session it is the automatic rotation of the normal view), kiosk mode, exit, size (VR) and recenter (on a headset), or menus in 2D/3D and hide toolbar (on a handheld screen),
* the **Phoenix menu**, with the same nodes and options as on the web page,
* an **info panel** with the properties of the object which was selected.

![The toolbar and the Phoenix menu of the XR user interface](../images/xr-ui-menu.png "The toolbar and the Phoenix menu of the XR user interface, shown in the normal view with xrPreview=true")

The menu is a view of the same `PhoenixMenuNode` tree the Phoenix menu of the web page shows. It is not a separate implementation of `PhoenixUI`, so whatever is added to the Phoenix menu appears in XR, and what is changed in XR is changed on the web page and in a saved state as well. This needs `phoenixMenuRoot` to be set in the configuration.

How it is laid out depends on the session:

| Session | Layout |
| --- | --- |
| VR, or AR on a headset | Panels standing in the world around the user, pointed at with the controllers |
| AR on a handheld screen | Panels fixed to the screen, used by touch. The **2D menu** / **3D menu** button of the toolbar changes to panels standing in the world and back |
| AR with DOM overlay | None: the web page itself is shown on top of the camera image |

AR starts without DOM overlay. An application which prefers the web page on top of the camera image, in the browsers which can do that, sets `ARManager.enableDomOverlay = true` before AR is started.

### Controls in VR

* **Trigger** on a panel: press it. On an event data object: select it. On nothing: fly where the controller points, for as long as it is held.
* **Left thumbstick**: walk. **Right thumbstick**: turn in steps, and move up and down. On a panel either thumbstick scrolls it.
* **Grip**: bring the panels back in front of you.

The **Size** button of the toolbar steps through the sizes the event display is shown at, which are `VRManager.scalePresets`: tabletop (1:50), room (1:10) and real size. `VRManager.defaultScalePreset` is the one a session starts with.

### Trying it without an XR device

The same user interface can be shown in the normal view, where it is fixed to the screen and used with the mouse or by touch. Add `xrPreview=true` to the URL, best together with `hideWidgets=true` so that the web page's own widgets are out of the way:

```
http://localhost:4200/atlas?xrPreview=true&hideWidgets=true
```

or call `eventDisplay.setXRUIPreview(true)`. This shows the panels as a handheld AR session does. It does not start an XR session, so it says nothing about controllers, movement or scale. The screenshots on this page were taken this way.

<img src="../images/xr-ui-handheld.png" alt="The toolbar of the XR user interface on a phone held upright" title="The toolbar on a phone held upright" width="300" />

Where the panels are fixed to the screen, the toolbar has a **Hide toolbar** button, which hides the panels and leaves a single **Show toolbar** button, to clear the view.

### Kiosk mode

For an exhibit, or anywhere it has to be very simple, **Kiosk mode** replaces the toolbar, the menu and the info panel by a few big buttons lying on the ground next to the detector, on the side the user starts on. By default these are **Animate event**, **Rotate** and **Full menu**, which brings everything else back. The buttons stay where they are while the detector turns, so it passes over them.

Kiosk mode is turned on with the **Kiosk mode** button of the toolbar, with `xrKiosk=true` in the URL, or with `eventDisplay.getXRUIManager().setKiosk(true)`. It stays on from one session to the next. A toolbar action with `showInKiosk: true` gets a button on the ground.

The buttons lie at the bottom of the detector, or on the floor where that is higher, as it is in VR at real size. In AR the detector floats in front of where the session started, so there the buttons are level with its bottom and not on the real floor.

![Buttons on the ground next to the detector in kiosk mode](../images/xr-ui-kiosk.png "Kiosk mode: buttons on the ground next to the detector")

### Adding to the toolbar

```ts
eventDisplay.getXRUIManager().addToolbarAction({
  id: 'clipping',
  label: 'Clipping',
  onClick: () => toggleClipping(),
  isActive: () => isClippingOn(),
});
```

An action with `showWhenCollapsed: true` keeps its button while the toolbar is hidden.

### Code

Everything is in `packages/phoenix-event-display/src/managers/three-manager/xr`:

* `ui/xr-canvas-panel.ts`: base of the panels. A panel is a mesh drawn with the 2D canvas API, which is given pointer positions and knows nothing about WebXR.
* `ui/xr-menu-panel.ts`, `ui/xr-toolbar-panel.ts`, `ui/xr-info-panel.ts`: the panels.
* `ui/xr-ui-manager.ts`: lays the panels out and routes pointer rays to them.
* `ui/xr-ui-dom-pointer.ts`: mouse and touch input for the preview.
* `xr-manager.ts`, `vr-manager.ts`, `ar-manager.ts`: the sessions, with their controllers, scale and movement.
