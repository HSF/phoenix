# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [4.2.4-alpha.0](https://github.com/HSF/phoenix/compare/v4.2.3...v4.2.4-alpha.0) (2026-12-30)


### Bug Fixes

* **app:** show 0 to 200 GeV in the ATLAS masterclass histogram ([74c6c04](https://github.com/HSF/phoenix/commit/74c6c04378affdef541db34bface3c0ef0df561e))
* **event-display:** free the memory of an experiment when it is left ([#1401](https://github.com/HSF/phoenix/issues/1401)) ([a73dfc7](https://github.com/HSF/phoenix/commit/a73dfc7b36bd6a5f17562b1027dfbdc2aaf16c3b))
* **event-display:** keep the theme state so Shift+T toggles both ways ([#1115](https://github.com/HSF/phoenix/issues/1115)) ([fb84272](https://github.com/HSF/phoenix/commit/fb84272a45d3a0fe2e644fd3880562aec94266db))
* **event-display:** read session replays from URL fragments ([debd202](https://github.com/HSF/phoenix/commit/debd2029dd7976151feb41b089f652cf430e47d8))
* **event-display:** read session replays from URL fragments ([c1cef36](https://github.com/HSF/phoenix/commit/c1cef36a283fd6ffc899477825e7da052527960b))
* **event-display:** refresh a fixed overlay with the new event as a snapshot ([#1077](https://github.com/HSF/phoenix/issues/1077)) ([613bb29](https://github.com/HSF/phoenix/commit/613bb29cc298a96d74ece99e46c690100fa61de1)), closes [#468](https://github.com/HSF/phoenix/issues/468) [#468](https://github.com/HSF/phoenix/issues/468)
* **event-display:** relocate misplaced EventAutoloader files and fix syntax error ([#1064](https://github.com/HSF/phoenix/issues/1064)) ([4cf4a57](https://github.com/HSF/phoenix/commit/4cf4a57d2cefde7d1f0b2981a0ecebc7db0fc0db))
* **masterclass:** emit result-recorded mass in GeV ([#1042](https://github.com/HSF/phoenix/issues/1042)) ([#1043](https://github.com/HSF/phoenix/issues/1043)) ([c770587](https://github.com/HSF/phoenix/commit/c77058731e2a98458111dc20bf9484aee2d25b9c))
* **phoenix-app:** guard isDestroyed in CMSComponent readIgArchive callback ([#1329](https://github.com/HSF/phoenix/issues/1329)) ([#1343](https://github.com/HSF/phoenix/issues/1343)) ([d61a5c9](https://github.com/HSF/phoenix/commit/d61a5c98da35ed7dbd930fbe361b5de389345f13))
* **phoenix-app:** guard missing VP geometry objects in VPToggleComponent ([#1327](https://github.com/HSF/phoenix/issues/1327)) ([#1345](https://github.com/HSF/phoenix/issues/1345)) ([7409dfa](https://github.com/HSF/phoenix/commit/7409dfa5e77746466821fd6e0be8bbdefc3ffb1b))
* **phoenix-app:** guard null element in GeometryComponent.copyCode ([#1330](https://github.com/HSF/phoenix/issues/1330)) ([#1342](https://github.com/HSF/phoenix/issues/1342)) ([3b3ff3d](https://github.com/HSF/phoenix/commit/3b3ff3d4ca26c246edb07928a899293e3d40e09a))
* **phoenix-app:** unsubscribe TrackML HTTP calls and guard isDestroyed ([#1328](https://github.com/HSF/phoenix/issues/1328)) ([#1344](https://github.com/HSF/phoenix/issues/1344)) ([1fc2af2](https://github.com/HSF/phoenix/commit/1fc2af26d2e0f681fb6aa158f91d191c5b5838e5))
* **ui-components:** accept zero detector opacity ([#1145](https://github.com/HSF/phoenix/issues/1145)) ([8b92021](https://github.com/HSF/phoenix/commit/8b92021fdb28bac9dfa0cc6cbf549a4b7580c276)), closes [#1141](https://github.com/HSF/phoenix/issues/1141)
* **ui-components:** avoid thousands comma in CartesianGrid inputs ([#1416](https://github.com/HSF/phoenix/issues/1416)) ([#1432](https://github.com/HSF/phoenix/issues/1432)) ([628d6ec](https://github.com/HSF/phoenix/commit/628d6ecac1664058f666b92c14976b426c2b2288))
* **ui-components:** cancel pending screenshot timer in MakePictureComponent ([#1216](https://github.com/HSF/phoenix/issues/1216)) ([8df1af1](https://github.com/HSF/phoenix/commit/8df1af19972b25480c57cdb3ab2ffe2f696a22d1))
* **ui-components:** cancel SSMode's deferred listener timer on destroy ([#1035](https://github.com/HSF/phoenix/issues/1035)) ([8657e7c](https://github.com/HSF/phoenix/commit/8657e7c0197e88ca235d4eb6b26ee996941b06bc)), closes [#1034](https://github.com/HSF/phoenix/issues/1034)
* **ui-components:** clean up recording timer and dialog on destroy ([#1353](https://github.com/HSF/phoenix/issues/1353)) ([526910f](https://github.com/HSF/phoenix/commit/526910f5252a85ab1eca327df97dc54342b8018b))
* **ui-components:** clear pending zoom timer before scheduling next ([#1218](https://github.com/HSF/phoenix/issues/1218)) ([58ce20e](https://github.com/HSF/phoenix/commit/58ce20e6f3dbb840be7ab73153f7a6bb845c14c4))
* **ui-components:** clear the MET input when resetting event browser filters ([#1109](https://github.com/HSF/phoenix/issues/1109)) ([1f9bc79](https://github.com/HSF/phoenix/commit/1f9bc799d6ed8eeb906d5907351d1b406738ef61))
* **ui-components:** correct histogram stats, persistence and redraw lifecycle ([b1e7ebc](https://github.com/HSF/phoenix/commit/b1e7ebc6a1d3731a5de38d1f8ee5cfd77ef5ec2e)), closes [#843](https://github.com/HSF/phoenix/issues/843)
* **ui-components:** defer object URL revoke in panel downloads ([#1031](https://github.com/HSF/phoenix/issues/1031)) ([beafa89](https://github.com/HSF/phoenix/commit/beafa89376dccf948ad9f4c7a4080473e0ffd653)), closes [#1030](https://github.com/HSF/phoenix/issues/1030)
* **ui-components:** dispose CDK OverlayRef on component destroy ([#1214](https://github.com/HSF/phoenix/issues/1214)) ([9785151](https://github.com/HSF/phoenix/commit/978515190182426d74af77d134b59b61e2261f65))
* **ui-components:** dispose the CDK OverlayRef in the remaining ui-menu panels ([#1396](https://github.com/HSF/phoenix/issues/1396)) ([a5784b9](https://github.com/HSF/phoenix/commit/a5784b9e18bddb00f88c74ba68d5884c6ab407b4)), closes [#1383](https://github.com/HSF/phoenix/issues/1383)
* **ui-components:** draw the out-of-range note on the plot and fit the panel on short screens ([f8fe33c](https://github.com/HSF/phoenix/commit/f8fe33cab7a2802f9a90c02fff4410983388232e))
* **ui-components:** guard empty collection in CollectionsInfoOverlayComponent ([#1163](https://github.com/HSF/phoenix/issues/1163)) ([#1165](https://github.com/HSF/phoenix/issues/1165)) ([76c2c03](https://github.com/HSF/phoenix/commit/76c2c0367349e1b5a0daf4ea5b4aaec68b69863f))
* **ui-components:** guard ssMode and use fullscreenchange listener in SSModeComponent ([#1164](https://github.com/HSF/phoenix/issues/1164)) ([#1166](https://github.com/HSF/phoenix/issues/1166)) ([634bdd1](https://github.com/HSF/phoenix/commit/634bdd18d91a9bfdc411769b49227bc5d2f540f1))
* **ui-components:** hide the outdated QR code when the share link is too long ([#1202](https://github.com/HSF/phoenix/issues/1202)) ([8c0e75c](https://github.com/HSF/phoenix/commit/8c0e75cd6adede911a11fb3d0874580dc8b6b86b))
* **ui-components:** hide the shortcuts button in screenshot mode ([#1057](https://github.com/HSF/phoenix/issues/1057)) ([1df0b45](https://github.com/HSF/phoenix/commit/1df0b459976f554bd8e025086039e41dc427e6ec))
* **ui-components:** ignore hidden overlays when hovering the eta-phi map ([#1370](https://github.com/HSF/phoenix/issues/1370)) ([c5559f1](https://github.com/HSF/phoenix/commit/c5559f1a3ba782955db9f4055fc2fd055be234d0))
* **ui-components:** ignore query strings and fragments in loadEvent file type detection ([#1395](https://github.com/HSF/phoenix/issues/1395)) ([2274f23](https://github.com/HSF/phoenix/commit/2274f23b44bc2641284a99aa0a5f1c3b50d14cac)), closes [events.zip#1](https://github.com/events.zip/issues/1) [zip#1](https://github.com/zip/issues/1) [#1384](https://github.com/HSF/phoenix/issues/1384)
* **ui-components:** invert overlay view toggle icon and tooltip ([#1191](https://github.com/HSF/phoenix/issues/1191)) ([#1199](https://github.com/HSF/phoenix/issues/1199)) ([2a1fcc2](https://github.com/HSF/phoenix/commit/2a1fcc2c5f2a2bcbe5daea72d0eaf483ff1a1676))
* **ui-components:** keep shifting the grid by pointer after the dialog closes ([#1114](https://github.com/HSF/phoenix/issues/1114)) ([edb0a12](https://github.com/HSF/phoenix/commit/edb0a128d2f01c5fae64b04d627c82fa83c82e77)), closes [#1113](https://github.com/HSF/phoenix/issues/1113)
* **ui-components:** keep the event selector on the displayed event ([#1124](https://github.com/HSF/phoenix/issues/1124)) ([7775733](https://github.com/HSF/phoenix/commit/7775733fa0fa9a82651259454eea0cef8daa67ae))
* **ui-components:** label the right object after sorting collections info ([#1119](https://github.com/HSF/phoenix/issues/1119)) ([7ac007a](https://github.com/HSF/phoenix/commit/7ac007a5285c5fa7d237aa6441f5060c54d7a95c))
* **ui-components:** leave screenshot mode when fullscreen is unavailable ([#1201](https://github.com/HSF/phoenix/issues/1201)) ([7ca7205](https://github.com/HSF/phoenix/commit/7ca72056a8a47436dcc39d41aca7d9688e9161c4))
* **ui-components:** make the masterclass panel readable on the light theme ([83de7b2](https://github.com/HSF/phoenix/commit/83de7b29897469c99f29d13e286beff4fb68107e))
* **ui-components:** read zipped events stored in a folder ([#1286](https://github.com/HSF/phoenix/issues/1286)) ([536dd91](https://github.com/HSF/phoenix/commit/536dd91e8007d0e6c3482a5a3a65e3c85815302c))
* **ui-components:** recompute animationPresetsKeys when @Input animationPresets changes ([#1194](https://github.com/HSF/phoenix/issues/1194)) ([#1196](https://github.com/HSF/phoenix/issues/1196)) ([9d940ea](https://github.com/HSF/phoenix/commit/9d940ea2e3505aa86b6fe1842412ac0aac3fff95))
* **ui-components:** refresh the collections info table when the event changes ([#1307](https://github.com/HSF/phoenix/issues/1307)) ([70e2617](https://github.com/HSF/phoenix/commit/70e2617e8aece69f883bec5e1bf8b7057f285662))
* **ui-components:** remove leading space from px unit in OverlayViewWindowComponent ([#1192](https://github.com/HSF/phoenix/issues/1192)) ([#1198](https://github.com/HSF/phoenix/issues/1198)) ([c75921d](https://github.com/HSF/phoenix/commit/c75921d74d7c7386d87ec1c57483db3a115d8f13))
* **ui-components:** report invalid .phnx files instead of failing silently ([#1033](https://github.com/HSF/phoenix/issues/1033)) ([e1bd57d](https://github.com/HSF/phoenix/commit/e1bd57dffe23c04f68a9471cbfcce57456fe7eea)), closes [#1032](https://github.com/HSF/phoenix/issues/1032)
* **ui-components:** resize overlays from their top left corner ([#1049](https://github.com/HSF/phoenix/issues/1049)) ([2329146](https://github.com/HSF/phoenix/commit/2329146181f72c62285ddf1d3f6450a184adc98b))
* **ui-components:** respect Enter on focused Event Browser buttons ([#1394](https://github.com/HSF/phoenix/issues/1394)) ([a0cf399](https://github.com/HSF/phoenix/commit/a0cf3994e4fb8ae112661fd91328be6290791831)), closes [HSF/phoenix#1392](https://github.com/HSF/phoenix/issues/1392)
* **ui-components:** select the closest object in the eta-phi map ([#1297](https://github.com/HSF/phoenix/issues/1297)) ([4f5aada](https://github.com/HSF/phoenix/commit/4f5aada0ecf203e7767b4409d0fe15a675ef29b0))
* **ui-components:** show an error when an imported file cannot be loaded ([#1321](https://github.com/HSF/phoenix/issues/1321)) ([42fb6a8](https://github.com/HSF/phoenix/commit/42fb6a8691180144936c0a966005ab321aefbdbd))
* **ui-components:** show an error when the AR session fails to start ([40dd7e3](https://github.com/HSF/phoenix/commit/40dd7e31588fac1c38e64b084765a3f4a013284a)), closes [#418](https://github.com/HSF/phoenix/issues/418)
* **ui-components:** show an error when the VR session fails to start ([#1121](https://github.com/HSF/phoenix/issues/1121)) ([371241b](https://github.com/HSF/phoenix/commit/371241b7415d77799db33feedd38946172824f01)), closes [#1110](https://github.com/HSF/phoenix/issues/1110) [#418](https://github.com/HSF/phoenix/issues/418)
* **ui-components:** show how many results fall outside the histogram range ([b9966cc](https://github.com/HSF/phoenix/commit/b9966cc3f1bd56ab3d9cf791b996138e87806a0f))
* **ui-components:** stop loading spinner after EventDataExplorerDialog fetch ([#1193](https://github.com/HSF/phoenix/issues/1193)) ([#1197](https://github.com/HSF/phoenix/issues/1197)) ([2d1bf11](https://github.com/HSF/phoenix/commit/2d1bf11e8b23594bac2fa3b2faa13e547d3919fa))
* **ui-components:** update the collections info table when a cut is applied ([#1391](https://github.com/HSF/phoenix/issues/1391)) ([75eb3df](https://github.com/HSF/phoenix/commit/75eb3df09ab78afd7a9594933cfb7ea1d00575b1))
* **ui-components:** validate screenshot size inputs in make-picture ([#1317](https://github.com/HSF/phoenix/issues/1317)) ([0ef3ef5](https://github.com/HSF/phoenix/commit/0ef3ef5d6c33fe96b0c4de8596ed3ecfcdd0e618))


* refactor(event-display)!: remove dependency on @angular/core (#1435) ([71b73b7](https://github.com/HSF/phoenix/commit/71b73b7404eb53a9a31a424dd5c548e564bfeffc)), closes [#1435](https://github.com/HSF/phoenix/issues/1435) [#1386](https://github.com/HSF/phoenix/issues/1386)


### Features

* add a command API for Phoenix with a palette, an Ask box, and an agent bridge ([#942](https://github.com/HSF/phoenix/issues/942)) ([#1039](https://github.com/HSF/phoenix/issues/1039)) ([4ff17a0](https://github.com/HSF/phoenix/commit/4ff17a0cb0f7804bcd57fae2105ebb9758303be4)), closes [#826](https://github.com/HSF/phoenix/issues/826)
* add a user interface for VR and AR ([#1346](https://github.com/HSF/phoenix/issues/1346)) ([76211fd](https://github.com/HSF/phoenix/commit/76211fd75be920ef2f5636401ed5ad30473d851a))
* **app:** hide the menu scrollbar if not needed ([#1027](https://github.com/HSF/phoenix/issues/1027)) ([bab4ede](https://github.com/HSF/phoenix/commit/bab4ede3184deb6cce314664d4ade55dd79e9a4f))
* **event-display:** allow restoring removed geometries from detector configuration ([#1058](https://github.com/HSF/phoenix/issues/1058)) ([b489cc3](https://github.com/HSF/phoenix/commit/b489cc3db8028d1e59998cbb58c8dd646d8291b2))
* **event-display:** load zipped version of event data in a generic way ([#441](https://github.com/HSF/phoenix/issues/441)) ([#1040](https://github.com/HSF/phoenix/issues/1040)) ([8e8761a](https://github.com/HSF/phoenix/commit/8e8761a53cb3fc38d709ad6cd46b99cb29182898))
* **phoenix-app:** add About landing page with user and developer links ([#1175](https://github.com/HSF/phoenix/issues/1175)) ([#1178](https://github.com/HSF/phoenix/issues/1178)) ([b620497](https://github.com/HSF/phoenix/commit/b620497d858604a016c5f751f1e96bb4b033524b))
* **ui-components:** add row count indicator in Collections Info ([#1365](https://github.com/HSF/phoenix/issues/1365)) ([#1376](https://github.com/HSF/phoenix/issues/1376)) ([d119402](https://github.com/HSF/phoenix/commit/d119402df673cd3b96b6ce81bdf44037817df1bc))
* **ui-components:** match runNumber in Event Browser search ([#1367](https://github.com/HSF/phoenix/issues/1367)) ([#1374](https://github.com/HSF/phoenix/issues/1374)) ([10f05a2](https://github.com/HSF/phoenix/commit/10f05a25e2c33a858cdc2c5b66237a85a4f7fdee))
* **ui-components:** notify when Share/Embed link copy succeeds ([#1368](https://github.com/HSF/phoenix/issues/1368)) ([#1371](https://github.com/HSF/phoenix/issues/1371)) ([8dacbef](https://github.com/HSF/phoenix/commit/8dacbef85b72ef3cde0d504a69689d166390cd0f))
* **ui-components:** select electrons and photons in the masterclass panel ([26c02c1](https://github.com/HSF/phoenix/commit/26c02c147911bd1bd7ad661320fd8e34a5b5c309))


### Performance Improvements

* **event-display:** checked the visibility of a collection in one pass ([#1318](https://github.com/HSF/phoenix/issues/1318)) ([45dd198](https://github.com/HSF/phoenix/commit/45dd19875aae50ffe7e3c4986f1366461512f7b3))
* **ui-components:** skipped the data of closed panels ([#1209](https://github.com/HSF/phoenix/issues/1209)) ([76e9354](https://github.com/HSF/phoenix/commit/76e9354f40d7b37b29572ad670b8ce0c05b5dae8))


### BREAKING CHANGES

* ThreeManager.originChanged and stopShifting are now ActiveVariable
instead of Angular EventEmitter. Use onUpdate()/update() instead of subscribe()/emit().





## [4.2.3](https://github.com/HSF/phoenix/compare/v4.2.2...v4.2.3) (2026-09-12)


### Bug Fixes

* **app:** better resizing behaviour of panels ([#1020](https://github.com/HSF/phoenix/issues/1020)) ([8be93b0](https://github.com/HSF/phoenix/commit/8be93b01d82ad57ddbb04cd5e2238bf44caa1df8))
* **app:** make histogram panel addition configurable ([#1021](https://github.com/HSF/phoenix/issues/1021)) ([588a250](https://github.com/HSF/phoenix/commit/588a250729751ad5314d699b3786518ec366fad3))


### Features

* add in-browser histogram panel using jsroot ([#840](https://github.com/HSF/phoenix/issues/840)) ([#843](https://github.com/HSF/phoenix/issues/843)) ([e9e9945](https://github.com/HSF/phoenix/commit/e9e99451f1bd0d827b91aecece83e614189666e8))





## [4.2.2](https://github.com/HSF/phoenix/compare/v4.2.1...v4.2.2) (2026-09-10)

**Note:** Version bump only for package phoenix-ng





## [4.2.1](https://github.com/HSF/phoenix/compare/v4.2.0...v4.2.1) (2026-09-10)


### Bug Fixes

* **ui-components,event-display:** declare imported deps, drop dead ones ([#1018](https://github.com/HSF/phoenix/issues/1018)) ([6bb3bb7](https://github.com/HSF/phoenix/commit/6bb3bb765daf691b77db94d5e72c047603dde793)), closes [#1017](https://github.com/HSF/phoenix/issues/1017)





# [4.2.0](https://github.com/HSF/phoenix/compare/v4.1.0...v4.2.0) (2026-09-10)


### Bug Fixes

* **event-display,app:** add explicit licence files ([3b86cd2](https://github.com/HSF/phoenix/commit/3b86cd283681cfc60238e0384fb093b48dcd58fc))
* revoke object URLs after use ([#992](https://github.com/HSF/phoenix/issues/992)) ([688327d](https://github.com/HSF/phoenix/commit/688327d82ec1602bb5926d69f349ebf860d389b5)), closes [#990](https://github.com/HSF/phoenix/issues/990)
* **ui-components:** close the dialog when a download animation cannot start ([#1006](https://github.com/HSF/phoenix/issues/1006)) ([0dcc7e0](https://github.com/HSF/phoenix/commit/0dcc7e02ae0c90b85468c178f305a692fee611ac))
* **ui-components:** guard view options teardown before init ([#1012](https://github.com/HSF/phoenix/issues/1012)) ([e151e4f](https://github.com/HSF/phoenix/commit/e151e4ffa3092567ae691fc8a9f3cf2dc63280f6))
* **ui-components:** tear down grid-shift subscriptions on destroy ([#993](https://github.com/HSF/phoenix/issues/993)) ([a36e4a1](https://github.com/HSF/phoenix/commit/a36e4a18690fd05b64520974e99012e78347aa60))
* **ui-components:** unsubscribe from download progress on destroy ([#1016](https://github.com/HSF/phoenix/issues/1016)) ([51d443a](https://github.com/HSF/phoenix/commit/51d443af41d89a63729fa956807d4f8635cec74b))





# [4.1.0](https://github.com/HSF/phoenix/compare/v4.0.1...v4.1.0) (2026-09-01)


### Bug Fixes

* **app,event-display:** removed deprecated tsconfig.json options to fix build errors ([09d9ea9](https://github.com/HSF/phoenix/commit/09d9ea92f633b0c601fd771f713debe5773daf45))
* **app:** improvements to how collections are shown ([#972](https://github.com/HSF/phoenix/issues/972)) ([111adb2](https://github.com/HSF/phoenix/commit/111adb254187b0a654b0143735595b7016916001))
* **app:** make the shortcuts font match the phoenix menu etc ([8e823a1](https://github.com/HSF/phoenix/commit/8e823a1741d6002bd079a786ad2c421f5679b993))
* **app:** missing icons in import pop up ([814ea2d](https://github.com/HSF/phoenix/commit/814ea2dc015302f7776f05e4d838d691eb3f9581))
* **app:** remove stale color-by configs from the ATLAS menu config ([ce55879](https://github.com/HSF/phoenix/commit/ce55879e8ae3961ff58f7593b700993bfd061a32))
* **event-display:** server staleness ([#976](https://github.com/HSF/phoenix/issues/976)) ([39571ad](https://github.com/HSF/phoenix/commit/39571ad893b086e63531e646749464135c1d7362))
* **event-display:** sync eta-phi view with 3d view visibility and cuts ([#966](https://github.com/HSF/phoenix/issues/966)) ([38d262c](https://github.com/HSF/phoenix/commit/38d262c4416306379f797bdc67aa5c5177f0b801))
* require confirmation before replaying shared sessions, harden remote fetch ([#883](https://github.com/HSF/phoenix/issues/883)) ([1c60e19](https://github.com/HSF/phoenix/commit/1c60e19138e55f3176d03894d76c19cae9f19d4a))
* restrict masterclass track selection to track-type collections (closes [#923](https://github.com/HSF/phoenix/issues/923)) ([de82cc9](https://github.com/HSF/phoenix/commit/de82cc92fe2cc16c8a84e696f7c1efd5f2250fbc))
* **ui:** make the cut menu numbers fully visible ([0d69ced](https://github.com/HSF/phoenix/commit/0d69ced3b0a95201008283e18bc25ba84da52f9b))
* **ui:** prevent loader from replacing progress bar with error overlay ([0e9bb8b](https://github.com/HSF/phoenix/commit/0e9bb8bbaa6946a53cd905074b33a89a2174aad5))
* **ui:** reflect the stored select value in phoenix menu dropdowns ([3a391b0](https://github.com/HSF/phoenix/commit/3a391b0c4574893791c87f59f6dfef99950dadb1))
* **ui:** remove non-fatal error display from loader completely ([6517ed4](https://github.com/HSF/phoenix/commit/6517ed473ac9e0615c52a8dd05116ebc2bc753ed))
* **ui:** revert cdkDrag on phoenix menu to fix color picker bug ([84770ea](https://github.com/HSF/phoenix/commit/84770eabf1013f3e16fa3efb67b5baa2c6664aff))


### Features

* Add download preset animations with curtain loader ([4bea4fa](https://github.com/HSF/phoenix/commit/4bea4fae5bf300aa96f1d6ef674f48e83b67d1ff))
* add session recording and replay for event exploration (closes [#883](https://github.com/HSF/phoenix/issues/883)) ([d639946](https://github.com/HSF/phoenix/commit/d63994635ea3be1be65c9b93a362c1cf7465f92d))
* **app:** fix for [#950](https://github.com/HSF/phoenix/issues/950), allows setting of precise clipping angles ([38c92c5](https://github.com/HSF/phoenix/commit/38c92c5a3697577d26fcb1411528c103f7f3d2ef))
* **app:** landing page version ([#980](https://github.com/HSF/phoenix/issues/980)) ([ed6dc29](https://github.com/HSF/phoenix/commit/ed6dc29566134101a70588e967848b04fc24cf4a))
* **event-display,ui:** Add a loader for ATLAS ESD/AOD files ([#975](https://github.com/HSF/phoenix/issues/975)) ([9654fb6](https://github.com/HSF/phoenix/commit/9654fb6891dc273e77b1a396e9e708875ebf118d))
* **io-options-dialog:** wire NotificationService to surface IO errors as toasts ([e6fde5e](https://github.com/HSF/phoenix/commit/e6fde5e480f2b27dc76417c02576941fdfe62326))
* **notification-toast:** add NotificationToastComponent to display service notifications via MatSnackBar (WA1 Step 3) ([c44c050](https://github.com/HSF/phoenix/commit/c44c05070d3211b350e8c6b096955189f1b57cad))
* **ui:** add shortcuts dialog and enable independent drag ([d8e8803](https://github.com/HSF/phoenix/commit/d8e880382ebc38c63b6bdf859478a49744780971))
* **ui:** show collection options as a compact icon toolbar ([3e937cb](https://github.com/HSF/phoenix/commit/3e937cbcedfe8ed4f7981316a904f4dc706ee9ff))





## [4.0.1](https://github.com/HSF/phoenix/compare/v4.0.0...v4.0.1) (2026-06-06)

**Note:** Version bump only for package phoenix-ng





# [4.0.0](https://github.com/HSF/phoenix/compare/v3.0.5...v4.0.0) (2026-06-06)


### Bug Fixes

* **accessibility:** add descriptive alt text ([8e16302](https://github.com/HSF/phoenix/commit/8e16302a891502e06a7049a8196fdbd75988da4e))
* add Angular 20 compatibility by upgrading dependencies and migrating to application builder ([a1bccdc](https://github.com/HSF/phoenix/commit/a1bccdc08533d666c2ef2a81ac399ed3b78cc8c8)), closes [#728](https://github.com/HSF/phoenix/issues/728)
* add missing ngOnDestroy cleanup in 4 UI components ([bb2278b](https://github.com/HSF/phoenix/commit/bb2278bbc30192b5b21ef45170aac4c7932d1dfe)), closes [#865](https://github.com/HSF/phoenix/issues/865)
* add unsubscribe mechanism to prevent callback memory leaks ([9c10385](https://github.com/HSF/phoenix/commit/9c10385cab5a7deec5e2e69e017a17ecfac15cf0))
* align screenshot mode button styling ([40bf07b](https://github.com/HSF/phoenix/commit/40bf07bc1d325db6ee8b10b765ce8ca06e479350))
* **app:** fixing tests ([9402d2f](https://github.com/HSF/phoenix/commit/9402d2fbb06f504fa23d2b8dd832cac205430057))
* **app:** isolate Jest and Cypress TypeScript types to restore IntelliSense ([4eee288](https://github.com/HSF/phoenix/commit/4eee288388c2ecb4bb7666e2755dc369d8449eeb))
* apply lint formatting fixes ([183294c](https://github.com/HSF/phoenix/commit/183294c0aef4e3a6296aa452a24a195cbedf433f))
* clean up event listeners in OverlayComponent and SSModeComponent ([54ba286](https://github.com/HSF/phoenix/commit/54ba286ee3d8544c3ab15ac1896390bc467765c4)), closes [#762](https://github.com/HSF/phoenix/issues/762)
* convert makeRequest() to async/await with proper error propagation ([8b770da](https://github.com/HSF/phoenix/commit/8b770dae39bd153d47a5c99d4c6b400eb1b7c201)), closes [#847](https://github.com/HSF/phoenix/issues/847)
* hide eta-phi panel button on LHCb section ([4f0c25c](https://github.com/HSF/phoenix/commit/4f0c25cc6e0bd5cdd7473448bb9aaad7ac276149))
* **io-options-dialog:** add try/catch for JSON parse errors with user feedback ([#842](https://github.com/HSF/phoenix/issues/842)) ([d77601f](https://github.com/HSF/phoenix/commit/d77601fdab3c90430d949cf83d74c9d772b8a960))
* **make-picture:** remove outdated size check for tiled screenshots ([6d7a5f0](https://github.com/HSF/phoenix/commit/6d7a5f04eaad59866761437d27e0f6f873fbc438))
* **release:** add OIDC permissions, pin action versions, fix exports warnings ([44dd281](https://github.com/HSF/phoenix/commit/44dd281ca9e421266843a8604c8604b4f0a116aa)), closes [#851](https://github.com/HSF/phoenix/issues/851)
* remove checkSize and disabled logic as requested ([c9ee693](https://github.com/HSF/phoenix/commit/c9ee693eeefb9521b3dda192929514d360e934ba))
* replace cypress-plugin-snapshots with @frsource/cypress-plugin-visual-regression-diff ([10b296a](https://github.com/HSF/phoenix/commit/10b296a03c710129d6d8dd293fb32a963dfba455)), closes [#733](https://github.com/HSF/phoenix/issues/733)
* replace hardcoded column exclusion list with configurable Input ([c693972](https://github.com/HSF/phoenix/commit/c6939727c9a80891f5d58fe1e31933bcf214d7fd))
* reset callbacks and state on view transitions ([0c12096](https://github.com/HSF/phoenix/commit/0c12096a59a88a20567cb12890f8a51cd7e1dae9))
* resolve duplicate AttributePipe and stabilize Angular 20 tests ([3646a9f](https://github.com/HSF/phoenix/commit/3646a9f4c69d098f01d8e9a79398088e1c90c539))
* restore default UI config for LHCb ([f4b4b4e](https://github.com/HSF/phoenix/commit/f4b4b4e13cc06a3d4002d40b738515e6bdbc2229))
* stabilize Jest tests for Angular 20 compatibility ([3270baf](https://github.com/HSF/phoenix/commit/3270baf572dddc958aab2e56ef19d2e0376d7a32))
* **test:** make setup-jest ESLint-safe for Angular 20 ([504a131](https://github.com/HSF/phoenix/commit/504a13186f22787d1545b859a6ee9cf1d7dbf4c0))
* **ui:** clear cycle-events interval on component destroy ([8b650d5](https://github.com/HSF/phoenix/commit/8b650d5fb26a37b62b43b715f5e65921e7b66127))
* **ui:** handle FileReader errors in IO options dialog ([005e6d1](https://github.com/HSF/phoenix/commit/005e6d1c44e43a704000ca80e421e306746ce38d))
* upgrade TypeScript to 5.7 with Jest ESM mocks ([7969ece](https://github.com/HSF/phoenix/commit/7969ece4ff3a169bb27f6cac0cb51b1188b54dfe))
* use Angular build configs for deploy scripts to avoid outputPath override ([5d5a986](https://github.com/HSF/phoenix/commit/5d5a986fbfb98d1fba4879415fa0aa32dc3c6cff))
* use distinct icon for collections info panel ([7cbb895](https://github.com/HSF/phoenix/commit/7cbb89510696e50f9bc3c4f4d73c76fa701b63e4))
* use InstancedMesh for CaloCells to prevent WebGL crash ([#474](https://github.com/HSF/phoenix/issues/474)) Signed-off-by: rx18-eng <remopanda78@gmail.com> ([766d3ba](https://github.com/HSF/phoenix/commit/766d3ba8fbd7924cc0be0c70c7495d5a52d5e85e))


### Features

* add eta-phi energy map panel ([012fb8d](https://github.com/HSF/phoenix/commit/012fb8d7a218aacc2d499d3ca4da06c7fd9e79ae))
* add event dataset browser with physics-aware filtering ([#861](https://github.com/HSF/phoenix/issues/861)) ([28a8995](https://github.com/HSF/phoenix/commit/28a8995a653579846efd50342952ff7e414d4a48))
* add masterclass panel and ATLAS masterclass landing page (closes [#835](https://github.com/HSF/phoenix/issues/835), closes [#915](https://github.com/HSF/phoenix/issues/915)) ([8a6784c](https://github.com/HSF/phoenix/commit/8a6784c649e1677bdb58cf12e750488f5fd2dfbb))
* add PHYSLITE ROOT file loader for ATLAS Open Data ([#823](https://github.com/HSF/phoenix/issues/823)) ([d9ff993](https://github.com/HSF/phoenix/commit/d9ff993fb74309cb28d87f8dd47b8d7d23615ce4))
* add track kinematics panel with config-driven columns ([846edca](https://github.com/HSF/phoenix/commit/846edcab55e0d88cd356c2c3568486d51de2b282))
* add URL deep linking with full view state sharing ([4124325](https://github.com/HSF/phoenix/commit/4124325e3fbdff737a5394802d1b0ca6469f75f9))
* make UI components configurable via UIMenuConfig ([#61](https://github.com/HSF/phoenix/issues/61)) ([09efeb8](https://github.com/HSF/phoenix/commit/09efeb8d6c4461eaeafc06176f5f070f6ce0355b))
* merge screenshot mode into make picture menu ([#540](https://github.com/HSF/phoenix/issues/540)) ([0edb178](https://github.com/HSF/phoenix/commit/0edb178f1285bba4ec555ced743a5ad4310d531c))
* **notification-service:** add NotificationService with 4 severity levels ([#886](https://github.com/HSF/phoenix/issues/886)) ([067155a](https://github.com/HSF/phoenix/commit/067155af4c8a7739f3d47e68273a379e194268d1))


### Performance Improvements

* **phoenix-ng:** isolate animation loop outside NgZone ([b8e1f98](https://github.com/HSF/phoenix/commit/b8e1f9875e6faaf4748a0b34beba926cebf460af)), closes [HSF/phoenix#827](https://github.com/HSF/phoenix/issues/827)





## [3.0.6](https://github.com/HSF/phoenix/compare/v3.0.5...v3.0.6) (2026-05-28)


### Bug Fixes

* **accessibility:** add descriptive alt text ([8e16302](https://github.com/HSF/phoenix/commit/8e16302a891502e06a7049a8196fdbd75988da4e))
* add Angular 20 compatibility by upgrading dependencies and migrating to application builder ([a1bccdc](https://github.com/HSF/phoenix/commit/a1bccdc08533d666c2ef2a81ac399ed3b78cc8c8)), closes [#728](https://github.com/HSF/phoenix/issues/728)
* add missing ngOnDestroy cleanup in 4 UI components ([bb2278b](https://github.com/HSF/phoenix/commit/bb2278bbc30192b5b21ef45170aac4c7932d1dfe)), closes [#865](https://github.com/HSF/phoenix/issues/865)
* add unsubscribe mechanism to prevent callback memory leaks ([9c10385](https://github.com/HSF/phoenix/commit/9c10385cab5a7deec5e2e69e017a17ecfac15cf0))
* align screenshot mode button styling ([40bf07b](https://github.com/HSF/phoenix/commit/40bf07bc1d325db6ee8b10b765ce8ca06e479350))
* **app:** fixing tests ([9402d2f](https://github.com/HSF/phoenix/commit/9402d2fbb06f504fa23d2b8dd832cac205430057))
* **app:** isolate Jest and Cypress TypeScript types to restore IntelliSense ([4eee288](https://github.com/HSF/phoenix/commit/4eee288388c2ecb4bb7666e2755dc369d8449eeb))
* apply lint formatting fixes ([183294c](https://github.com/HSF/phoenix/commit/183294c0aef4e3a6296aa452a24a195cbedf433f))
* clean up event listeners in OverlayComponent and SSModeComponent ([54ba286](https://github.com/HSF/phoenix/commit/54ba286ee3d8544c3ab15ac1896390bc467765c4)), closes [#762](https://github.com/HSF/phoenix/issues/762)
* hide eta-phi panel button on LHCb section ([4f0c25c](https://github.com/HSF/phoenix/commit/4f0c25cc6e0bd5cdd7473448bb9aaad7ac276149))
* **io-options-dialog:** add try/catch for JSON parse errors with user feedback ([#842](https://github.com/HSF/phoenix/issues/842)) ([d77601f](https://github.com/HSF/phoenix/commit/d77601fdab3c90430d949cf83d74c9d772b8a960))
* **make-picture:** remove outdated size check for tiled screenshots ([6d7a5f0](https://github.com/HSF/phoenix/commit/6d7a5f04eaad59866761437d27e0f6f873fbc438))
* **release:** add OIDC permissions, pin action versions, fix exports warnings ([44dd281](https://github.com/HSF/phoenix/commit/44dd281ca9e421266843a8604c8604b4f0a116aa)), closes [#851](https://github.com/HSF/phoenix/issues/851)
* remove checkSize and disabled logic as requested ([c9ee693](https://github.com/HSF/phoenix/commit/c9ee693eeefb9521b3dda192929514d360e934ba))
* replace cypress-plugin-snapshots with @frsource/cypress-plugin-visual-regression-diff ([10b296a](https://github.com/HSF/phoenix/commit/10b296a03c710129d6d8dd293fb32a963dfba455)), closes [#733](https://github.com/HSF/phoenix/issues/733)
* replace hardcoded column exclusion list with configurable Input ([c693972](https://github.com/HSF/phoenix/commit/c6939727c9a80891f5d58fe1e31933bcf214d7fd))
* reset callbacks and state on view transitions ([0c12096](https://github.com/HSF/phoenix/commit/0c12096a59a88a20567cb12890f8a51cd7e1dae9))
* resolve duplicate AttributePipe and stabilize Angular 20 tests ([3646a9f](https://github.com/HSF/phoenix/commit/3646a9f4c69d098f01d8e9a79398088e1c90c539))
* restore default UI config for LHCb ([f4b4b4e](https://github.com/HSF/phoenix/commit/f4b4b4e13cc06a3d4002d40b738515e6bdbc2229))
* stabilize Jest tests for Angular 20 compatibility ([3270baf](https://github.com/HSF/phoenix/commit/3270baf572dddc958aab2e56ef19d2e0376d7a32))
* **test:** make setup-jest ESLint-safe for Angular 20 ([504a131](https://github.com/HSF/phoenix/commit/504a13186f22787d1545b859a6ee9cf1d7dbf4c0))
* **ui:** clear cycle-events interval on component destroy ([8b650d5](https://github.com/HSF/phoenix/commit/8b650d5fb26a37b62b43b715f5e65921e7b66127))
* **ui:** handle FileReader errors in IO options dialog ([005e6d1](https://github.com/HSF/phoenix/commit/005e6d1c44e43a704000ca80e421e306746ce38d))
* upgrade TypeScript to 5.7 with Jest ESM mocks ([7969ece](https://github.com/HSF/phoenix/commit/7969ece4ff3a169bb27f6cac0cb51b1188b54dfe))
* use Angular build configs for deploy scripts to avoid outputPath override ([5d5a986](https://github.com/HSF/phoenix/commit/5d5a986fbfb98d1fba4879415fa0aa32dc3c6cff))
* use distinct icon for collections info panel ([7cbb895](https://github.com/HSF/phoenix/commit/7cbb89510696e50f9bc3c4f4d73c76fa701b63e4))
* use InstancedMesh for CaloCells to prevent WebGL crash ([#474](https://github.com/HSF/phoenix/issues/474)) Signed-off-by: rx18-eng <remopanda78@gmail.com> ([766d3ba](https://github.com/HSF/phoenix/commit/766d3ba8fbd7924cc0be0c70c7495d5a52d5e85e))


### Features

* add eta-phi energy map panel ([012fb8d](https://github.com/HSF/phoenix/commit/012fb8d7a218aacc2d499d3ca4da06c7fd9e79ae))
* add event dataset browser with physics-aware filtering ([#861](https://github.com/HSF/phoenix/issues/861)) ([28a8995](https://github.com/HSF/phoenix/commit/28a8995a653579846efd50342952ff7e414d4a48))
* add PHYSLITE ROOT file loader for ATLAS Open Data ([#823](https://github.com/HSF/phoenix/issues/823)) ([d9ff993](https://github.com/HSF/phoenix/commit/d9ff993fb74309cb28d87f8dd47b8d7d23615ce4))
* add URL deep linking with full view state sharing ([4124325](https://github.com/HSF/phoenix/commit/4124325e3fbdff737a5394802d1b0ca6469f75f9))
* make UI components configurable via UIMenuConfig ([#61](https://github.com/HSF/phoenix/issues/61)) ([09efeb8](https://github.com/HSF/phoenix/commit/09efeb8d6c4461eaeafc06176f5f070f6ce0355b))
* merge screenshot mode into make picture menu ([#540](https://github.com/HSF/phoenix/issues/540)) ([0edb178](https://github.com/HSF/phoenix/commit/0edb178f1285bba4ec555ced743a5ad4310d531c))






## [3.0.5](https://github.com/HSF/phoenix/compare/v3.0.4...v3.0.5) (2024-11-30)

**Note:** Version bump only for package phoenix-ng





## 3.0.4 (2024-11-29)

**Note:** Version bump only for package phoenix-ng





## [3.0.3](https://github.com/HSF/phoenix/compare/v3.0.2...v3.0.3) (2024-11-22)

**Note:** Version bump only for package phoenix-ng





## [3.0.2](https://github.com/HSF/phoenix/compare/v3.0.1...v3.0.2) (2024-11-22)

**Note:** Version bump only for package phoenix-ng





## [3.0.1](https://github.com/HSF/phoenix/compare/v2.17.0...v3.0.1) (2024-11-22)

**Note:** Version bump only for package phoenix-ng





# 3.0.0 (2024-11-21)

**Note:** Version bump only for package phoenix-ng





# 2.17.0 (2024-11-21)

**Note:** Version bump only for package phoenix-ng





# 2.16.0 (2024-03-24)

**Note:** Version bump only for package phoenix-ng





## [2.15.2](https://github.com/HSF/phoenix/compare/v2.15.1...v2.15.2) (2024-03-22)

**Note:** Version bump only for package phoenix-ng





## 2.15.1 (2024-03-22)

**Note:** Version bump only for package phoenix-ng





# [2.15.0](https://github.com/HSF/phoenix/compare/v2.14.1...v2.15.0) (2024-03-21)


### Reverts

* Revert "chore(release): v2.15.0" ([8f018e7](https://github.com/HSF/phoenix/commit/8f018e7c11284d3dfd4290f84e87949b8ac2e9d7))
* Revert "Set the initial value of sparsity to 2" ([0bc057e](https://github.com/HSF/phoenix/commit/0bc057ea0f356401ed23640c3b82ef53ca6be5ec))





## 2.14.1 (2023-05-14)


### Bug Fixes

* configure git when trying to release ([fc4ae96](https://github.com/HSF/phoenix/commit/fc4ae96efdb5ce47db09c0e026fce4561a42ec24))





# [2.14.0](https://github.com/HSF/phoenix/compare/v2.13.0...v2.14.0) (2023-03-22)

**Note:** Version bump only for package phoenix-ng





# [2.13.0](https://github.com/HSF/phoenix/compare/v2.12.0...v2.13.0) (2023-03-02)


### Reverts

* Revert "Updated versions to try to reduce yarn warnings" ([477845f](https://github.com/HSF/phoenix/commit/477845f916b9da939a8fbe8c3eb7278684255813))





# [2.12.0](https://github.com/HSF/phoenix/compare/v2.11.4...v2.12.0) (2023-01-13)

**Note:** Version bump only for package phoenix-ng

## [2.11.4](https://github.com/HSF/phoenix/compare/v2.11.3...v2.11.4) (2022-10-27)

### Bug Fixes

- linting ([219913d](https://github.com/HSF/phoenix/commit/219913d7687e543c6a46e4e2b0894729e7a31931))

## [2.11.3](https://github.com/HSF/phoenix/compare/v2.11.2...v2.11.3) (2022-10-03)

### Bug Fixes

- **app:** Update entry point of ui library after angular migration. ([ff3b85f](https://github.com/HSF/phoenix/commit/ff3b85f4932d6f9bc1333f61a915328f1f5ab144))

## [2.11.2](https://github.com/HSF/phoenix/compare/v2.11.0...v2.11.2) (2022-10-03)

### Reverts

- Revert "Simple angular 14 fix" ([f40beac](https://github.com/HSF/phoenix/commit/f40beac4947bdff5bb2e7543756f057c31761f30))
- Revert "Revert to using symlinking for development flow" ([4695101](https://github.com/HSF/phoenix/commit/4695101d84fdaa38583ee3eab29b246b0bd0bafe))
- Revert "Improve scripts after removing phoenix-event-display from phoenix-ng 'paths'" ([24ecd77](https://github.com/HSF/phoenix/commit/24ecd773dd0a362f02b3bb924b637ae9cee8e7f8))

## [2.11.1](https://github.com/HSF/phoenix/compare/v2.11.0...v2.11.1) (2022-09-29)

**Note:** Version bump only for package phoenix-ng

# [2.11.0](https://github.com/HSF/phoenix/compare/v2.10.0...v2.11.0) (2022-09-13)

### Bug Fixes

- **app:** generic error handling ([09b048f](https://github.com/HSF/phoenix/commit/09b048f43ff7ea89b76849df3e7c99279d53210d))

### Features

- **app:** add e2e tests for phoenix app ([69544e6](https://github.com/HSF/phoenix/commit/69544e6eca5c98a222eb2dcbf9f93593ccd54f20))
- **app:** add global error handling ([e1b368f](https://github.com/HSF/phoenix/commit/e1b368f734ca7f731fd1dd775697fb68d43dd9da))
- **event-display:** load root geometry in io options correctly ([ff77aaa](https://github.com/HSF/phoenix/commit/ff77aaa0c938e83f9075072bd2f5d5a66def5e7d))
- **event-display:** use jsroot 7 to load root json geometry ([5518a3e](https://github.com/HSF/phoenix/commit/5518a3ececb50fdb5a346c9b2999a43249d16dac))
- **event-display:** use url inside of objects for loading jsroot geometries ([a54d302](https://github.com/HSF/phoenix/commit/a54d302e321cd064e62dc5e05136727e6a8dfd9b))

# [2.10.0](https://github.com/HSF/phoenix/compare/v2.9.0...v2.10.0) (2022-07-21)

### Bug Fixes

- **app:** rename pheonix-menu-item to phoenix-menu-item ([7057d74](https://github.com/HSF/phoenix/commit/7057d74f3a99bd0592c66af133116a8925fef51b))

### Features

- **app:** allow customization of options in experiment info component ([7c10787](https://github.com/HSF/phoenix/commit/7c1078733bca23ff29542b1c9b536af41faabeba))
- **app:** allow customization of options in experiment info component ([f56fa96](https://github.com/HSF/phoenix/commit/f56fa96d3eddee2aeea9def7b29a0bc82aa9c75d))
- **app:** reorganize range slider ([57d4ed1](https://github.com/HSF/phoenix/commit/57d4ed1115a258f1eaea14200e5557578b7e121f))

# [2.9.0](https://github.com/HSF/phoenix/compare/v2.8.0...v2.9.0) (2022-06-17)

### Bug Fixes

- **event-display:** fix clipping angle not being applied from menu config ([62bf178](https://github.com/HSF/phoenix/commit/62bf178263d0aa278c2570ad6a209da28c207c5b))

### Features

- **app:** add component to periodically cycle through events ([05ae1d6](https://github.com/HSF/phoenix/commit/05ae1d6db8892d4504d3f5532cb165b31663bcc8))
- update all packages ([9276ef9](https://github.com/HSF/phoenix/commit/9276ef92ce52e24f7492aabd51831c07ddef0673))
- **app:** make sure all volumes are transparent in LHCb ([7e36462](https://github.com/HSF/phoenix/commit/7e364625af06af3cc2a965fc2500bc4faedc73cb))
- **app:** new event data for LHCb ([6dfc949](https://github.com/HSF/phoenix/commit/6dfc94902f2510f78853a104135665b073cfb8b1))

# [2.8.0](https://github.com/HSF/phoenix/compare/v2.7.0...v2.8.0) (2022-05-16)

### Features

- **app:** run3 LHCb geometry optimized for visualization with phoenix ([bb15c77](https://github.com/HSF/phoenix/commit/bb15c770467bbfb07de9ef5fbc700e1c343ec8f8))

# [2.7.0](https://github.com/HSF/phoenix/compare/v2.6.0...v2.7.0) (2022-04-05)

### Features

- **app:** add object clipping for upper and lower geometry ([1788560](https://github.com/HSF/phoenix/commit/1788560fb3f6a3e2e0862cd7ca12c31779a0c3da))
- **app:** add start clipping angle ([21877b6](https://github.com/HSF/phoenix/commit/21877b6276e2be488e305fb079becabb1936c5bf))
- **app:** add start clipping angle and opening angle for object clipping ([12b1754](https://github.com/HSF/phoenix/commit/12b1754161db803abdf74afcd4d75732f8905503))
- **app:** add start clipping angle and opening angle for object clipping ([a8336ae](https://github.com/HSF/phoenix/commit/a8336ae568613aa5cc1afc07bf0be5c157940ac2))
- **app:** add start clipping angle and opening angle for object clipping ([7673435](https://github.com/HSF/phoenix/commit/7673435057de21095faa658f618fd1f911238ada))
- **app:** add start clipping angle and opening angle for object clipping ([3255a65](https://github.com/HSF/phoenix/commit/3255a65a8aa04d6f1a58b7724a10032cdd071e7e))

# [2.6.0](https://github.com/HSF/phoenix/compare/v2.5.2...v2.6.0) (2022-02-28)

### Bug Fixes

- **app:** export file explorer component to fix build ([fb400da](https://github.com/HSF/phoenix/commit/fb400dab16f5de1d5538fd40da79ecda0262ec6b))
- **app:** fix file node only having one children ([6747cd0](https://github.com/HSF/phoenix/commit/6747cd0843b9fe480ca35a10668c60e191a9194f))
- **app:** fix folder icon fill ([8cfdc1d](https://github.com/HSF/phoenix/commit/8cfdc1df3ad18d6d32d301d9cf61e055c31c2c56))
- **app:** fix tabbing in svg file ([ee62b7c](https://github.com/HSF/phoenix/commit/ee62b7c9d7c42269a6b39cec4a8945eeb9a76ac1))
- **app:** fix types in templates ([545c956](https://github.com/HSF/phoenix/commit/545c95681093f25e7e9ea026c66fdfe91e25ec4f))
- **app:** use workaround for phoenix menu config types in templates ([9d109e5](https://github.com/HSF/phoenix/commit/9d109e5e26a863951f82a93a4c610a9fd19e90c5))

### Features

- update packages ([f2ed0a3](https://github.com/HSF/phoenix/commit/f2ed0a366520c597349403a8648d384d907da0f6))
- **app:** add event data explorer component ([abd5393](https://github.com/HSF/phoenix/commit/abd5393fec8b2f1cac53b52f42b200b844757092))
- **app:** add file and folder icons ([40c1c0c](https://github.com/HSF/phoenix/commit/40c1c0c7d3a7f7fbffbfb365269d1c911c4058e8))
- **app:** add file explorer component ([7e2ebf5](https://github.com/HSF/phoenix/commit/7e2ebf5a8a1772578c6e90f3b56c65baedc0a423))
- **app:** add icon for event data explorer ([ad2e667](https://github.com/HSF/phoenix/commit/ad2e667a247aff59c2b614dff1f7c8fc0cfaceaa))
- **app:** add ring loader component ([853faf1](https://github.com/HSF/phoenix/commit/853faf166a3c027b13209bb4c21b689c3a18d688))
- **app:** enable strict templates ([a0406bd](https://github.com/HSF/phoenix/commit/a0406bdb43350c3359e6bbe4875cd17ac043936a))
- **app:** improve and simplify file explorer and event data explorer ([82572c6](https://github.com/HSF/phoenix/commit/82572c623ec1f322e75253c153a260929348840c))
- **app:** pass api url as input to event data explorer ([f28c8ba](https://github.com/HSF/phoenix/commit/f28c8bad7e7672e921c470d9399a3231219f2497))
- **app:** remove redundant file icon ([c01c450](https://github.com/HSF/phoenix/commit/c01c450c6e951bf02c127196d23dc7e47e4f7608))
- **app:** use cdk tree instead of material tree for simplicity ([87c1eee](https://github.com/HSF/phoenix/commit/87c1eeee9ec9f2f02a3fcc658dd9828e71791d7b))
- **app:** use filled icon to indicate unopened folder ([18d7517](https://github.com/HSF/phoenix/commit/18d75177e2f6180461f30d4c1818f254c9514f9c))
- **app:** working event data explorer ([7970da1](https://github.com/HSF/phoenix/commit/7970da1c5ccf954da8e9d7d46b5c77dc92001f1b))
- **app:** working file explorer ([0447853](https://github.com/HSF/phoenix/commit/04478536f35fc9deb95f4548143d81477596b9c0))
- **app:** working file tree using material tree ([4ce4964](https://github.com/HSF/phoenix/commit/4ce4964a4468b488b78b488026ddd80dffaf3867))

## [2.5.2](https://github.com/HSF/phoenix/compare/v2.6.0-alpha...v2.5.2) (2022-01-15)

### Bug Fixes

- **app:** use rp3e11's fork of ngx-slider ([660b053](https://github.com/HSF/phoenix/commit/660b053d4cf339fd4714e7b268ba60778dcaed00))

## [2.5.1](https://github.com/HSF/phoenix/compare/v2.5.0...v2.5.1) (2021-12-27)

### Bug Fixes

- **app:** fix entry files of phoenix-ui-components ([e41d36f](https://github.com/HSF/phoenix/commit/e41d36f2464fb079cc5f3fad849b31892a5d0e76))

# [2.5.0](https://github.com/HSF/phoenix/compare/v2.4.0...v2.5.0) (2021-12-20)

### Bug Fixes

- **app:** delegated filtering operation from ts onto html template along with moving the checkbox inline with "choose selection" dropdown ([f995a1a](https://github.com/HSF/phoenix/commit/f995a1a10d725da77f9d9ce6aa9b1e46b9390163))
- **app:** do not load local config if set in URL ([5aa1038](https://github.com/HSF/phoenix/commit/5aa1038c1f2c5cd5a47d34e20f992a77dd970011))
- **app:** do not load local config if set in URL ([94c7e04](https://github.com/HSF/phoenix/commit/94c7e04ba840795cf0c23ed25295a96d99b2ddcf))
- **app:** fix error in qrcode component ([7c9cd19](https://github.com/HSF/phoenix/commit/7c9cd19db61d4f2cd6aee214d8519dc6bb8179dd))
- **app:** make checkbox labels consistent ([84735f9](https://github.com/HSF/phoenix/commit/84735f9fa65c7d1fb29a13b4c235901c505fa6a6))
- **app:** removed the redundant "checkbox-wrapper" class and replaced "hide" class with d-none bootstrap class ([36f077c](https://github.com/HSF/phoenix/commit/36f077c375f304668401fbf4cab201e31804e01c))
- **app:** worked on the requested pr changes ([d7bbc08](https://github.com/HSF/phoenix/commit/d7bbc086a62087c45eb1f185232dafad25bfae73))
- **app:** worked upon final comments on pr ([17d81d3](https://github.com/HSF/phoenix/commit/17d81d3aed9dcfff29e3dae82ce2d3cd94d11cbb))
- **event-display:** lint fix ([9b6fe8f](https://github.com/HSF/phoenix/commit/9b6fe8f316ffbb88ed1caa66647f2e92887f28a6))
- **event-display:** moved inline styles onto scss ([2ca8174](https://github.com/HSF/phoenix/commit/2ca817491243482c9a45608fd9938b9b0d2355cd))

### Features

- **app:** fix imports after sass update ([2550f7d](https://github.com/HSF/phoenix/commit/2550f7d2c3a81bee1a9ca157a70068ea1cb843da))
- update packages ([26444f1](https://github.com/HSF/phoenix/commit/26444f15aba104f86357670f0e54e255dcf85123))
- **app:** add a checkbox to hide invisible objects in collections ([1a39c59](https://github.com/HSF/phoenix/commit/1a39c59295655b138f4b52098a16f2d8de971339))
- **app:** added a checkbox to hide invisible objects in collections ([aa75963](https://github.com/HSF/phoenix/commit/aa759630ca16d875fed9b2224df13839ab11fa2c))
- **app:** manually generate qrcode ([474bcc7](https://github.com/HSF/phoenix/commit/474bcc7fe4cede8fe2a02830a40dc2a0d4c3333a))
- **app:** QR code generation with ng-qrcode ([f35d146](https://github.com/HSF/phoenix/commit/f35d146ae766d9435985365df57e2bb9f5b343de))
- **event-display:** added sorting feature in collections table ([8666b3a](https://github.com/HSF/phoenix/commit/8666b3ab4e9735a2c3d301b3cc06e8819081033e))
- **event-display:** improve JiveXML loader ([34a783c](https://github.com/HSF/phoenix/commit/34a783c0bfbc68f57abbb68e50fb9dc9e0cf1d40)), closes [#364](https://github.com/HSF/phoenix/issues/364)

# [2.4.0](https://github.com/HSF/phoenix/compare/v2.3.2...v2.4.0) (2021-10-28)

### Bug Fixes

- **app:** proper code format with yarn lint in Info Panel ([dbb0f16](https://github.com/HSF/phoenix/commit/dbb0f168de91f5d8d9302101e4f462cd6b802818))
- **app:** take version for phoenix-event-display ([17e5c11](https://github.com/HSF/phoenix/commit/17e5c11b84df554d3293741014d4a7d9c6de2499))
- **event-display:** handle AR and VR permission errors ([dfbc6a2](https://github.com/HSF/phoenix/commit/dfbc6a2e97236408bcaa808221ca837576a1b6c5))

### Features

- update all packages ([c0af497](https://github.com/HSF/phoenix/commit/c0af4975040881e6151cc2af36a2ea89da1938d8))
- **app:** Display Phoenix Version in Info Panel ([5cc08b4](https://github.com/HSF/phoenix/commit/5cc08b4e52cded24074df1681fc2369a93c529d0))

## [2.3.2](https://github.com/HSF/phoenix/compare/v2.3.1...v2.3.2) (2021-09-28)

**Note:** Version bump only for package phoenix-ng

## [2.3.1](https://github.com/HSF/phoenix/compare/v2.3.0...v2.3.1) (2021-09-28)

**Note:** Version bump only for package phoenix-ng

# [2.3.0](https://github.com/HSF/phoenix/compare/v2.2.0...v2.3.0) (2021-09-20)

### Bug Fixes

- **app:** fix homepage button active style ([bc7d375](https://github.com/HSF/phoenix/commit/bc7d3759e000f8baeb5ca527e06b7bc04593eb69))

### Features

- Upgrade all packages ([4698ea4](https://github.com/HSF/phoenix/commit/4698ea4ed623c579e0720fd9d2a0dbdb16985181))
- **app:** add class for blank button ([4df157b](https://github.com/HSF/phoenix/commit/4df157b90f656c4e270294d660efd9652b053779))
- **app:** handle collection columns symbols more optimally ([69c3d1e](https://github.com/HSF/phoenix/commit/69c3d1e35bf6ae0dc621a91c8ddaddada65bd1b4))
- **app:** keyboard a11y for io options dialog ([860be71](https://github.com/HSF/phoenix/commit/860be71f700c0469cf138f957c0a24c221078dae))
- **app:** make overlay and collections info keyboard accessible ([eb31a83](https://github.com/HSF/phoenix/commit/eb31a83bdce3ba322a187e041d1e30738072d08f))
- **app:** make Phoenix menu keyboard accessible ([ba7d66f](https://github.com/HSF/phoenix/commit/ba7d66ffd9a83ba58b3f06d8d8a8169d678646d8))
- **app:** make UI menu buttons keyboard accessible ([69473fd](https://github.com/HSF/phoenix/commit/69473fd461ec236f698ba3df0be0c919b29a3dd1))
- **app:** make UI menu keyboard accessible ([a18fa6f](https://github.com/HSF/phoenix/commit/a18fa6f28db98ec6ce6ee0c3310cc77b88a7b84c))
- **app:** make view options accessible through keyboard ([a50a0d1](https://github.com/HSF/phoenix/commit/a50a0d1614fe46f183299b3918aad525e3d7f29f))
- **app:** making clipping options keyboard accessible ([4d1bd95](https://github.com/HSF/phoenix/commit/4d1bd95f40c2c31fe99085c152ab0c9237ac2325))
- **app:** show cut objects in collections info panel ([318acc9](https://github.com/HSF/phoenix/commit/318acc9ab68707bb6d0db91f30fbd7c95002b586))

# [2.2.0](https://github.com/HSF/phoenix/compare/v2.1.0...v2.2.0) (2021-08-03)

### Bug Fixes

- **app:** add gltf extension to VP geometry ([2ab23d2](https://github.com/HSF/phoenix/commit/2ab23d20d9fc65be05a4aa407537a42c13a3a153))
- **app:** finalize AR toggle ([3f1d3f5](https://github.com/HSF/phoenix/commit/3f1d3f56d3d3c4a084707b97f7f083dde0d1a15f))
- **app:** fix VP geometry performance, Rich geometry bug ([04b87ae](https://github.com/HSF/phoenix/commit/04b87ae4b726bacfa05dd5414074afd3cf7a6cac))
- **app:** make AR toggle buttons unavailable when not supported ([445c0e3](https://github.com/HSF/phoenix/commit/445c0e37be48eb3dc7bcb64b6ad857f8d4541bce))
- Fix linting issues and update code ([dc7d74a](https://github.com/HSF/phoenix/commit/dc7d74a9bedb86a27fdd8a5326108e20274eafbd))

### Features

- **event-display:** add option to scale vertices ([08c8e00](https://github.com/HSF/phoenix/commit/08c8e00a2297adf6e5e36fbbd1096ea7e7ac8660))
- **event-display:** improve handling of scale option and add it for vertices ([34d9b2c](https://github.com/HSF/phoenix/commit/34d9b2c70f9e2b4cd2df16663c73aa8992a78dc4))
- update all packages including Angular ([9a88331](https://github.com/HSF/phoenix/commit/9a883317c910e928ef9164b9f5495972426b0494))
- update packages except Angular ([26eff0e](https://github.com/HSF/phoenix/commit/26eff0ee71bbaed9afa484bfddeaa695044fc447))
- upgrade all packages ([36486b8](https://github.com/HSF/phoenix/commit/36486b8523ac35a6f9565bba6ffc11252ccb40e6))
- **app:** option to start AR with or without DOM overlay ([9a6c243](https://github.com/HSF/phoenix/commit/9a6c24311621eaed644da582876345cee04415b0))

# [2.1.0](https://github.com/HSF/phoenix/compare/v2.0.0...v2.1.0) (2021-06-28)

### Bug Fixes

- **app:** apply fixes after updating Angular using CLI ([b2316bf](https://github.com/HSF/phoenix/commit/b2316bfb4485cf3865fd8868f8ac3bde54b62ed9))
- **app:** clean packages not used in phoenix-ng ([037af62](https://github.com/HSF/phoenix/commit/037af62579394a72dc3ba7777055d6ada3d8908a))
- **app:** downgrade typescript to 4.2.4 ([cb3bc28](https://github.com/HSF/phoenix/commit/cb3bc28a80f2f47bbef0536ff42b35c2fab9e242))
- **app:** fix build of phoenix-ui-components ([8a3094d](https://github.com/HSF/phoenix/commit/8a3094d3cc16a95b397f7051e500c1e94af1677d))
- **app:** fix development serve build and update material ui styles ([dcf8010](https://github.com/HSF/phoenix/commit/dcf8010688179d2be0f6675a4683459958875776))
- **app:** fix node_modules path in angular config ([3525101](https://github.com/HSF/phoenix/commit/3525101149c6451093afb323cd29e0850f6e4f43))
- **app:** improve styles of phoenix menu ([ac0a0c4](https://github.com/HSF/phoenix/commit/ac0a0c46902fcaea7c6d6fc94ad788a0b93a778c))
- **app:** make config visible with scrollable phoenix menu ([ab42d98](https://github.com/HSF/phoenix/commit/ab42d98e3d949d54665987588b078aab4b20d52a))
- **app:** remove the full LHCb run3 geometry ([7a0c895](https://github.com/HSF/phoenix/commit/7a0c895270fa44af6b5ba0ab9217f3c493baea72))
- **app:** update Angular packages and fix compilation bug ([51fd924](https://github.com/HSF/phoenix/commit/51fd924a7d3c5a0a643991ba3b501ab645dd6211))

### Features

- **app:** Add the new LHCb run3 geometry into multiple parts ([40139b7](https://github.com/HSF/phoenix/commit/40139b743554b4670be9488c54139ba06e089fdd))
- **app:** add toggle for AR ([a703bdd](https://github.com/HSF/phoenix/commit/a703bddcbfa5860239a905dc2c160f289a8e633c))
- **app:** allow scrolling for phoenix menu ([3068d42](https://github.com/HSF/phoenix/commit/3068d4202093f5dcb3e909d909fb2b45aae54be1))
- **event-display:** combine repeating code for VR and AR into XR ([50fc5f7](https://github.com/HSF/phoenix/commit/50fc5f77367a898e5a48a2e2f3ec6c67e92749e5))
- **event-display:** create a common xr-manager ([2700aaf](https://github.com/HSF/phoenix/commit/2700aafc1b561d263ffe5bd55e02075957f69e47))
- **event-display:** extend ARManager from XRManager ([ae76d4a](https://github.com/HSF/phoenix/commit/ae76d4a0b9a56de07b6dfa75198cc2614ba081db))
- **event-display:** implement AR ([ef47fb0](https://github.com/HSF/phoenix/commit/ef47fb079acd70694479c0f370fc40f1fd372204))

# [2.0.0](https://github.com/HSF/phoenix/compare/v1.7.0...v2.0.0) (2021-06-08)

### Bug Fixes

- **event-display:** fix collision animation ([3e5d80d](https://github.com/HSF/phoenix/commit/3e5d80da441996aa5f905382125ff37b69ff02a3))
- fix misc errors and improve styles ([124a272](https://github.com/HSF/phoenix/commit/124a272fdb2ae75ee5883abdbfb5a2cfb2ef9251))
- **app:** add correct LHCb event data file ([4e0799a](https://github.com/HSF/phoenix/commit/4e0799af834b2b348afbaeb9abd42d434ed9f7a3))
- **app:** automatically load the new LHCb data file ([7b778ba](https://github.com/HSF/phoenix/commit/7b778ba4784bfecd045dba3933d350774e5e3f0a))
- **app:** fix fullscreen test ([be477a0](https://github.com/HSF/phoenix/commit/be477a0d0dc1f44a3e0ea68a92b5d0c642cd617a))
- **app:** remove redundant CSS and classes ([d2b7d34](https://github.com/HSF/phoenix/commit/d2b7d34f01e7fd7df18f1ab5acaf56ccf49610fc))
- **app:** show overlays in SS mode ([364e643](https://github.com/HSF/phoenix/commit/364e6434ced3bfab11a435428693cb8149bbd89b))

### Features

- **app:** ability to toggle background in overlay view ([aeee757](https://github.com/HSF/phoenix/commit/aeee757adfe25491b866d82758b7e5464ad8c88a))
- **app:** add embed in sharable link constructor ([8a0c0b1](https://github.com/HSF/phoenix/commit/8a0c0b1b423e7c7b8dd6935a266d6158a8fc5125))
- **app:** add embed menu with a URL option for embed ([56c6eff](https://github.com/HSF/phoenix/commit/56c6eff388fef027cfbe9e9b0ff0ea4513689808))
- **app:** add experiment link to embed menu ([1bc14f9](https://github.com/HSF/phoenix/commit/1bc14f94edfa87bb6c752bc009ed790b54f3cf5e))
- **app:** add load progress based on number of loaded items ([20ef288](https://github.com/HSF/phoenix/commit/20ef288ee3ade9f1c6535e225c992993b62f6b01))
- **app:** add loading progress to all experiments ([b557cfb](https://github.com/HSF/phoenix/commit/b557cfb42710eeccc8182f9d2c4c6e45ecc25eb9))
- **app:** add more options to embed menu ([575d29a](https://github.com/HSF/phoenix/commit/575d29ad1becbfaa4ce96371cc2bc77ffda3e474))
- **app:** allow content in UI menu and display items in a straight row ([e3d83ea](https://github.com/HSF/phoenix/commit/e3d83ea7e3e7bf43e850e837b61770788747acdb))
- **app:** create embed menu component ([5fe6685](https://github.com/HSF/phoenix/commit/5fe66859c5546dfdcd063097b7a5aaa3fd3acad5))
- **app:** get experiment link dynamically and add tests for embed menu ([cc9590d](https://github.com/HSF/phoenix/commit/cc9590dd2f8d0482ed781603e12780cbfe8c2640))
- **app:** improve background colors ([110ca01](https://github.com/HSF/phoenix/commit/110ca0133e86937b57c959edcfd9bee5b11e3479))
- **app:** improve background colors ([2c97f5c](https://github.com/HSF/phoenix/commit/2c97f5cc4f0d9e2933010350f02570b98a7d1f51))
- **app:** make animation presets configurable ([bd5f161](https://github.com/HSF/phoenix/commit/bd5f1617ab2a9f2b169089e3c57862b264fec984))
- **app:** setup for preset scene animations ([6e919e1](https://github.com/HSF/phoenix/commit/6e919e1b7f735ff15e83997d7b5a7b8ca94db441))
- **app:** upgrade Angular version ([f31e66a](https://github.com/HSF/phoenix/commit/f31e66a959e43383e4cdf629d4251bcb8eefde4f))
- **event-display:** add a sample animation preset ([e07725a](https://github.com/HSF/phoenix/commit/e07725a08c79e214a5f11cf902872f74e25a32fa))
- **event-display:** improve preset animation ([2371f75](https://github.com/HSF/phoenix/commit/2371f75ed224bd26ffbfb88a299daf7c5ce16543))
- update all packages ([7d2eb64](https://github.com/HSF/phoenix/commit/7d2eb6422375801de66642d7d8be3b26551af551))
- **event-display:** add color options to tracks collections ([90aea3c](https://github.com/HSF/phoenix/commit/90aea3cec7d080e976299602bf0f113ba6dcba1b))
- **event-display:** color options for event data objects ([9908cc9](https://github.com/HSF/phoenix/commit/9908cc904742d1f1eceb750ffda531f5802ed2fa))
- **event-display:** implement embed menu ([872f708](https://github.com/HSF/phoenix/commit/872f7085aabdaa952f0cffb5bab82e7a021582fb))
- **event-display:** only show selected color by options ([3041166](https://github.com/HSF/phoenix/commit/3041166ccc64609501d867471277687b17383b97))
- **event-dosplay:** improve processing of PlanarCaloCells in Phoenix loader ([5a8fe9f](https://github.com/HSF/phoenix/commit/5a8fe9f3f431611760f56806900c132ad3e36b03))

# [1.9.0](https://github.com/HSF/phoenix/compare/v1.7.0...v1.9.0) (2021-05-16)

### Bug Fixes

- **app:** add correct LHCb event data file ([4e0799a](https://github.com/HSF/phoenix/commit/4e0799af834b2b348afbaeb9abd42d434ed9f7a3))
- **app:** automatically load the new LHCb data file ([7b778ba](https://github.com/HSF/phoenix/commit/7b778ba4784bfecd045dba3933d350774e5e3f0a))
- **app:** fix fullscreen test ([be477a0](https://github.com/HSF/phoenix/commit/be477a0d0dc1f44a3e0ea68a92b5d0c642cd617a))
- **app:** remove redundant CSS and classes ([d2b7d34](https://github.com/HSF/phoenix/commit/d2b7d34f01e7fd7df18f1ab5acaf56ccf49610fc))
- **app:** show overlays in SS mode ([364e643](https://github.com/HSF/phoenix/commit/364e6434ced3bfab11a435428693cb8149bbd89b))

### Features

- **app:** add embed in sharable link constructor ([8a0c0b1](https://github.com/HSF/phoenix/commit/8a0c0b1b423e7c7b8dd6935a266d6158a8fc5125))
- **app:** add embed menu with a URL option for embed ([56c6eff](https://github.com/HSF/phoenix/commit/56c6eff388fef027cfbe9e9b0ff0ea4513689808))
- **app:** add experiment link to embed menu ([1bc14f9](https://github.com/HSF/phoenix/commit/1bc14f94edfa87bb6c752bc009ed790b54f3cf5e))
- **app:** add load progress based on number of loaded items ([20ef288](https://github.com/HSF/phoenix/commit/20ef288ee3ade9f1c6535e225c992993b62f6b01))
- **app:** add loading progress to all experiments ([b557cfb](https://github.com/HSF/phoenix/commit/b557cfb42710eeccc8182f9d2c4c6e45ecc25eb9))
- **app:** add more options to embed menu ([575d29a](https://github.com/HSF/phoenix/commit/575d29ad1becbfaa4ce96371cc2bc77ffda3e474))
- **app:** allow content in UI menu and display items in a straight row ([e3d83ea](https://github.com/HSF/phoenix/commit/e3d83ea7e3e7bf43e850e837b61770788747acdb))
- **app:** create embed menu component ([5fe6685](https://github.com/HSF/phoenix/commit/5fe66859c5546dfdcd063097b7a5aaa3fd3acad5))
- **app:** get experiment link dynamically and add tests for embed menu ([cc9590d](https://github.com/HSF/phoenix/commit/cc9590dd2f8d0482ed781603e12780cbfe8c2640))
- **event-display:** add color options to tracks collections ([90aea3c](https://github.com/HSF/phoenix/commit/90aea3cec7d080e976299602bf0f113ba6dcba1b))
- **event-display:** color options for event data objects ([9908cc9](https://github.com/HSF/phoenix/commit/9908cc904742d1f1eceb750ffda531f5802ed2fa))
- **event-display:** implement embed menu ([872f708](https://github.com/HSF/phoenix/commit/872f7085aabdaa952f0cffb5bab82e7a021582fb))
- **event-display:** only show selected color by options ([3041166](https://github.com/HSF/phoenix/commit/3041166ccc64609501d867471277687b17383b97))
- **event-dosplay:** improve processing of PlanarCaloCells in Phoenix loader ([5a8fe9f](https://github.com/HSF/phoenix/commit/5a8fe9f3f431611760f56806900c132ad3e36b03))

# [1.8.0](https://github.com/HSF/phoenix/compare/v1.7.0...v1.8.0) (2021-05-01)

### Bug Fixes

- **app:** remove redundant CSS and classes ([d2b7d34](https://github.com/HSF/phoenix/commit/d2b7d34f01e7fd7df18f1ab5acaf56ccf49610fc))
- **app:** show overlays in SS mode ([364e643](https://github.com/HSF/phoenix/commit/364e6434ced3bfab11a435428693cb8149bbd89b))

### Features

- **app:** add embed in sharable link constructor ([8a0c0b1](https://github.com/HSF/phoenix/commit/8a0c0b1b423e7c7b8dd6935a266d6158a8fc5125))
- **app:** add embed menu with a URL option for embed ([56c6eff](https://github.com/HSF/phoenix/commit/56c6eff388fef027cfbe9e9b0ff0ea4513689808))
- **app:** add experiment link to embed menu ([1bc14f9](https://github.com/HSF/phoenix/commit/1bc14f94edfa87bb6c752bc009ed790b54f3cf5e))
- **app:** add load progress based on number of loaded items ([20ef288](https://github.com/HSF/phoenix/commit/20ef288ee3ade9f1c6535e225c992993b62f6b01))
- **app:** add loading progress to all experiments ([b557cfb](https://github.com/HSF/phoenix/commit/b557cfb42710eeccc8182f9d2c4c6e45ecc25eb9))
- **app:** add more options to embed menu ([575d29a](https://github.com/HSF/phoenix/commit/575d29ad1becbfaa4ce96371cc2bc77ffda3e474))
- **app:** allow content in UI menu and display items in a straight row ([e3d83ea](https://github.com/HSF/phoenix/commit/e3d83ea7e3e7bf43e850e837b61770788747acdb))
- **app:** create embed menu component ([5fe6685](https://github.com/HSF/phoenix/commit/5fe66859c5546dfdcd063097b7a5aaa3fd3acad5))
- **app:** get experiment link dynamically and add tests for embed menu ([cc9590d](https://github.com/HSF/phoenix/commit/cc9590dd2f8d0482ed781603e12780cbfe8c2640))
- **event-display:** add color options to tracks collections ([90aea3c](https://github.com/HSF/phoenix/commit/90aea3cec7d080e976299602bf0f113ba6dcba1b))
- **event-display:** color options for event data objects ([9908cc9](https://github.com/HSF/phoenix/commit/9908cc904742d1f1eceb750ffda531f5802ed2fa))
- **event-display:** implement embed menu ([872f708](https://github.com/HSF/phoenix/commit/872f7085aabdaa952f0cffb5bab82e7a021582fb))

# [1.7.0](https://github.com/EdwardMoyse/phoenix/compare/v1.6.1...v1.7.0) (2021-04-21)

### Bug Fixes

- **event-display:** handle older json hit format again ([edcd567](https://github.com/EdwardMoyse/phoenix/commit/edcd56770fcb865d39592cb3f4d130cd26b3919a))

### Features

- **app:** option for custom import handlers ([99b161e](https://github.com/EdwardMoyse/phoenix/commit/99b161e76109fb2b99031a35ac72fbe31596f44b))
- **app:** structure to allow custom event data import options ([5a37573](https://github.com/EdwardMoyse/phoenix/commit/5a3757392a28e59d986637eb51801c3cd0a34fb3))
- **app:** support for importing with LHCb loader ([8c6bd89](https://github.com/EdwardMoyse/phoenix/commit/8c6bd89bafcd3f4123365f36f36f49d83f4352d8))

## [1.6.1](https://github.com/HSF/phoenix/compare/v1.6.0...v1.6.1) (2021-04-19)

### Bug Fixes

- **app:** update three.js for phoenix-ui-components ([6f5af5e](https://github.com/HSF/phoenix/commit/6f5af5edd5450d7143bd94de00c2186bd3b8d87e))
- **event-display:** animation event with clipping because of maximum callstack reached ([e5d6639](https://github.com/HSF/phoenix/commit/e5d6639ca5698162160d4d64545916087dd5f066))

# [1.6.0](https://github.com/HSF/phoenix/compare/v1.5.0...v1.6.0) (2021-04-18)

### Bug Fixes

- **app:** consistent input styling and fix share icon ([2e3455d](https://github.com/HSF/phoenix/commit/2e3455dd58c2c6f6bd0018651073a52f46716de4))
- **app:** event selection should show current event ([a65d8ac](https://github.com/HSF/phoenix/commit/a65d8ac2feebf140181f20a81098b6174212ae32))
- **app:** improve icons svg code ([d944837](https://github.com/HSF/phoenix/commit/d944837b0ba1c97ef8441599b6447b7ffbd56aec))
- **app:** revert added URL options and UI components package.json ([96f0649](https://github.com/HSF/phoenix/commit/96f06498b58a87e2fa035e94bb76b05f13aaaa75))
- **app:** update the ATLAS default configuration ([eadbd59](https://github.com/HSF/phoenix/commit/eadbd59bb674af2d23cf0fc32b56c3483c12953b))
- **event-display:** update default configuration ([b21cd72](https://github.com/HSF/phoenix/commit/b21cd7291ecacafa3764e16fcbf0ed75d783027f))

### Features

- **app:** add calibration event for ATLAS ([8e6ffcb](https://github.com/HSF/phoenix/commit/8e6ffcb23c424d0e702a2c9eb0595be9fe33a20d))
- **app:** bind clipping state with UI menu ([40bbba0](https://github.com/HSF/phoenix/commit/40bbba07311d6c23b59d5d5409d190c2721bc395))
- **app:** complete dialog for share link and embed ([50c2584](https://github.com/HSF/phoenix/commit/50c2584107d132e8f7161c28ce4d88479e30c4ed))
- **app:** create component for shareable link constructor ([181dfa8](https://github.com/HSF/phoenix/commit/181dfa8b0d05888f89a27f4640466f9b57c06568))
- **app:** don't show hits in collection info ([c550a41](https://github.com/HSF/phoenix/commit/c550a41860c97a223527ecc2da4e66fb644a0844))
- **app:** fix link creation and improve link constructor ([2cedfec](https://github.com/HSF/phoenix/commit/2cedfeceb99b2d105bd603b8290b15fcfe5cdf0e))
- **event-display:** add guidelines and simplify some coordinate transformations ([56f94f0](https://github.com/HSF/phoenix/commit/56f94f043b5bdf5e521c05e0bc058186c78270ad))
- **event-display:** create an active observable variable ([854e543](https://github.com/HSF/phoenix/commit/854e5439a1ebeba80940989a716338f1542984db))
- upgrade all packages except three.js ([8e2eff4](https://github.com/HSF/phoenix/commit/8e2eff4b58e02f19cefd3e02e7edf92a81474783))
- upgrade three.js except for CMSObjects ([0b2dd8a](https://github.com/HSF/phoenix/commit/0b2dd8a8860ed49feb16a247b52aa0b21452a251))
- **app:** setup link share form ([b10bb7a](https://github.com/HSF/phoenix/commit/b10bb7aa14e373191bea6508d723c79c42c3f2b3))
- **event-display:** introduce new URL options and improve handling them ([f7cd6b4](https://github.com/HSF/phoenix/commit/f7cd6b4b6059db82900bc9a0245d8365a5917e8b))

# [1.5.0](https://github.com/HSF/phoenix/compare/v1.4.1...v1.5.0) (2021-03-24)

### Bug Fixes

- remove JSROOT source files from repo ([7bcd7ba](https://github.com/HSF/phoenix/commit/7bcd7bad7bca398242697828ae3189927ff37e89))
- **app:** clean index.html ([ebb2324](https://github.com/HSF/phoenix/commit/ebb2324fc32625ed55492817036542a55d3f5481))
- **event-display:** fix jsroot loading root file ([8cbcaa5](https://github.com/HSF/phoenix/commit/8cbcaa5d2e4ba89940d65d217e302e7500305641))

### Features

- **app:** ability to import ig archive in CMS ([9540af5](https://github.com/HSF/phoenix/commit/9540af5d08ab2867e6ef0496a1bd1e3215e91af7))
- **app:** add ability to import zip with both jivexml and json ([5d62da8](https://github.com/HSF/phoenix/commit/5d62da8aed3621adfff3f8a712e27ff6978efb22))
- **app:** Add more realistic geometry for ATLAS ([d207bad](https://github.com/HSF/phoenix/commit/d207bad4f72f9ae5e423c61fa7dc56eebc99c3b7))
- **app:** allow loading compressed jivexml (multiple files) ([d4f3cc7](https://github.com/HSF/phoenix/commit/d4f3cc7a7a5f8e5f2f7e94ce0cc99165debd9952))
- **app:** allow loading compressed json event data (multiple files) ([360fb20](https://github.com/HSF/phoenix/commit/360fb20d75f793131cf22471cf6a2db959f5c1f0))
- **app:** dont process zip through json or jivexml import ([17b4e85](https://github.com/HSF/phoenix/commit/17b4e8587ac7743b9c556c73fa3a48862e9ad4ef))
- **app:** dynamically define supported event formats for io import ([1449cbe](https://github.com/HSF/phoenix/commit/1449cbedec631f4c0d69ad35129c64a949e493e4))
- **app:** make event data io options configurable ([989ac0e](https://github.com/HSF/phoenix/commit/989ac0ec0a50b9130fc01613735eb1f3c4b226e4))
- **event-display:** allow resize and improve tests and drop improving CPU usage ([a474af2](https://github.com/HSF/phoenix/commit/a474af23b05766e2f5ae32850cf9338603ed1cc3))
- **event-display:** resize canvas with window resize ([5ea04f1](https://github.com/HSF/phoenix/commit/5ea04f174b5adbe54af0aa4663466c5b6291c0a2))
- **event-display:** update to use CDN for JSROOT ([2fa310f](https://github.com/HSF/phoenix/commit/2fa310fc0171bd19e0ec1b75322eba6b532e5bfe))
- **event-display:** use latest version of JSROOT ([fbd584e](https://github.com/HSF/phoenix/commit/fbd584edb3dbfd436cdbe18a876c59ec05e43aa4))

## [1.4.1](https://github.com/HSF/phoenix/compare/v1.4.0...v1.4.1) (2021-02-26)

**Note:** Version bump only for package phoenix-ng

# [1.4.0](https://github.com/HSF/phoenix/compare/v1.3.0...v1.4.0) (2021-02-16)

### Bug Fixes

- **event-display:** improve object selection from uuid and label input ([3475836](https://github.com/HSF/phoenix/commit/3475836eacca1485f6dddab8dc049bbb605a5e27))

### Features

- **app:** ability to add label ([cccd3ed](https://github.com/HSF/phoenix/commit/cccd3ed22583dd9061e09a1c8cf455ee60db7a22))
- **app:** add label icon and form ([a65a83e](https://github.com/HSF/phoenix/commit/a65a83ece414ae86e5ed66bbb1f97a97a0bd09e7))
- **app:** put overlay widgets in a container ([2bd20a8](https://github.com/HSF/phoenix/commit/2bd20a8da319f92460baa873e35e0af2829f3cd7))
- **event-display:** delete label on empty value and change add label icon ([3756330](https://github.com/HSF/phoenix/commit/3756330d06c459662a0e99d447e5984ebea87e27))
- **event-display:** set up add label to object functions ([db261a6](https://github.com/HSF/phoenix/commit/db261a6fe5b770f912bef080f1ceec6374a81d08))
- Update Angular and all packages to latest ([f4c2e31](https://github.com/HSF/phoenix/commit/f4c2e31207e890436a6387e2e34ef31e3d0c48a6))

# [1.3.0](https://github.com/HSF/phoenix/compare/v1.2.0...v1.3.0) (2021-01-16)

### Bug Fixes

- **app:** improve IO code ([a09be14](https://github.com/HSF/phoenix/commit/a09be1491f1357bd3c5925d6f6bba7d101dd6e94))
- **app:** make import words consistent ([08e771d](https://github.com/HSF/phoenix/commit/08e771d4bb76873ed6931f8aee485925c7f34889))
- **app:** minor test improvements ([8a0d5cf](https://github.com/HSF/phoenix/commit/8a0d5cf26ad06302ae7d6879863aad8dcd17e0ba))
- **app:** upgrade to ngx-slider ([6c9b928](https://github.com/HSF/phoenix/commit/6c9b9282fbb1832105dbbd1b54255b9f542ce859))
- **event-display:** code improvements ([f94c0e4](https://github.com/HSF/phoenix/commit/f94c0e40384ee95f22ba1a92938cf124a6d89a31))
- **event-display:** fix parsing of GLTF geometry ([dc5d489](https://github.com/HSF/phoenix/commit/dc5d489fd2b2730b9d235851c09baf86d88325d3))

### Features

- **app:** restyle IO options ([1542808](https://github.com/HSF/phoenix/commit/15428081d748d8e8f548c6d76ef46358d28c82be))
- **app:** support for importing ROOT geometry ([89adb25](https://github.com/HSF/phoenix/commit/89adb258182bf27a22748ddd14a3880de9a89af3))

# [1.2.0](https://github.com/9inpachi/phoenix/compare/v1.1.0...v1.2.0) (2020-12-06)

### Bug Fixes

- **app:** add missing icons to assets ([7256013](https://github.com/9inpachi/phoenix/commit/7256013e712f8d3fa62b7cbf54fb7bd42e25d725))
- **app:** change max value for energy cuts ([e9d2b17](https://github.com/9inpachi/phoenix/commit/e9d2b172b6f695ca3a0f9ee27aef3521d975de54))
- **app:** fix geometry demo code ([4ffbd9b](https://github.com/9inpachi/phoenix/commit/4ffbd9b0af6fb5d2500ee2b1612a723677221079))
- **app:** fix tests ([fa110c2](https://github.com/9inpachi/phoenix/commit/fa110c2f839985d2eab9540cd6138c68596d27ff))
- **app:** fix TrackML geometry ([640a6e3](https://github.com/9inpachi/phoenix/commit/640a6e3dea0029b5d484f1b1570018d1b2ef4108))
- **app:** loading state after everything else loads ([edef465](https://github.com/9inpachi/phoenix/commit/edef46591ba8951c2306d133d947e1351bf56746)), closes [#187](https://github.com/9inpachi/phoenix/issues/187)
- **app:** make ngOnInit async and await geom load ([298c075](https://github.com/9inpachi/phoenix/commit/298c07585b9b97bdc937be9eec08f60ee1d049bd)), closes [#187](https://github.com/9inpachi/phoenix/issues/187)
- **app:** make VR icon disabled not hidden ([8712753](https://github.com/9inpachi/phoenix/commit/87127539d62197d6414e76e9bb5a39512c422452))
- **app:** minor fixes for ss mode ([ac829ae](https://github.com/9inpachi/phoenix/commit/ac829ae1c70c780583d729ef6b871e4bf78a2b33))
- **app:** minor test fix ([73e2bf4](https://github.com/9inpachi/phoenix/commit/73e2bf437c4f72f962843a97e3a8d3abaaf2ca3a))
- **app:** renable trackML ([4016564](https://github.com/9inpachi/phoenix/commit/40165643555f7789c825c6ba1c9bc1aaf9afb6f4))
- **app:** revert phoenix-ui-components package.json ([640155b](https://github.com/9inpachi/phoenix/commit/640155b2c0b1164e7b2b5e1f033e61c846fee42d))
- **app:** use optional chaining for fullscreen in SS mode ([6234655](https://github.com/9inpachi/phoenix/commit/6234655c3a5030088991787e91ddb67d9201bcf8))
- **event-display:** fix applying state for range slider ([c36a222](https://github.com/9inpachi/phoenix/commit/c36a222779a278f9aba6c774f3793e8fc44e0490))
- **event-display:** fix loading and add default view to experiments ([ab8feb4](https://github.com/9inpachi/phoenix/commit/ab8feb45ecd0fba4ae2eb32deb528763f166b5d3))
- **event-display:** stop animation loop on home ([c39ecd3](https://github.com/9inpachi/phoenix/commit/c39ecd3d57744e5ad117de6cd0aafc2c81b5c58d))
- **event-display:** update configuration in tests ([18f8db2](https://github.com/9inpachi/phoenix/commit/18f8db2e7d9cf5ccbcf1111112d4fec0449fa087))

### Features

- **app:** add tests for screenshot mode toggle ([18f27c5](https://github.com/9inpachi/phoenix/commit/18f27c59457f1f149879bf300ccc25b57f949a0f))
- **app:** add toggle for screenshot mode ([22a1ec8](https://github.com/9inpachi/phoenix/commit/22a1ec8903ac80d72f564eca29e49d15cbd411ce))
- **app:** adding default configuration for ATLAS ([9b765c5](https://github.com/9inpachi/phoenix/commit/9b765c51dca9ef12c39ba79956b34e75320ddc12))
- **app:** component for toggling antialiasing ([5545d80](https://github.com/9inpachi/phoenix/commit/5545d80ea67a4d803c8c7839accd76f06b2a2fe8))
- **app:** enter fullscreen in screenshot mode ([70f139f](https://github.com/9inpachi/phoenix/commit/70f139fd23f5430b95aeb4741ff03b040cd40358))
- **app:** Get GeometryDemo working again ([8f91dbd](https://github.com/9inpachi/phoenix/commit/8f91dbd16dcb3648fd66db20051a911d4abf0835))
- **app:** hide overlays screenshot mode ([4fd0197](https://github.com/9inpachi/phoenix/commit/4fd0197a700240a1b40828b288e6bbb7d1b4d72f))
- **app:** make loader generic ([ff10477](https://github.com/9inpachi/phoenix/commit/ff10477b40fae8554813b283a644c6aeb421f88a))
- **app:** rename antialias toggle to performance and add icon ([5b3cbae](https://github.com/9inpachi/phoenix/commit/5b3cbae8171b5f2d0006de5991be0c32f97af4e4))
- **app:** set up performance mode with selection ([947f6bf](https://github.com/9inpachi/phoenix/commit/947f6bf2f4da25528de3ab3eeb44c579c084d9a6))
- **app:** support to start or deploy phoenix with a single event ([09003a2](https://github.com/9inpachi/phoenix/commit/09003a281337b98c32ac8f5542d6debebedd64b5))
- **app:** use event display loader in Angular component ([25b2a9d](https://github.com/9inpachi/phoenix/commit/25b2a9df57b48b0b372358f5350648e3b1b7e846))
- **event-display:** ability to add geometry to a menu folder ([30b0383](https://github.com/9inpachi/phoenix/commit/30b0383664419581a76457ab11189aa559fd911b))
- **event-display:** handle loading better ([9474565](https://github.com/9inpachi/phoenix/commit/9474565a2bc9b3764cb0970df14ed79a1d943a03))
- **event-display:** use object to simplify configuration ([4b10452](https://github.com/9inpachi/phoenix/commit/4b10452a80aed8e67ddac5d550cc9fd15383bad3))

# [1.1.0](https://github.com/9inpachi/phoenix/compare/v1.0.2...v1.1.0) (2020-11-07)

### Bug Fixes

- **app:** fix attribute pipe ([0980379](https://github.com/9inpachi/phoenix/commit/09803798a1e5bef8a02e004a63a671d666d0a56a))
- **app:** fix tests ([f87c587](https://github.com/9inpachi/phoenix/commit/f87c5876f5a7a83ef3f0a1cb71ff345b492f4263))
- **app:** fix tests ([fd5c475](https://github.com/9inpachi/phoenix/commit/fd5c4757c575a7c7a3980bd9a12e010e325fa683))
- **app:** fix tests 2 and add assets to phoenix-ui ([3527eb4](https://github.com/9inpachi/phoenix/commit/3527eb4dd91f79a016f3557b6b8b976f52d30307))
- **app:** ignore ng libraries in lerna bootstrap ([eb699c1](https://github.com/9inpachi/phoenix/commit/eb699c1844221577c397764f11495a43a676dd61))
- **app:** rename phoenix-ui to phoenix-ui-components ([bec982c](https://github.com/9inpachi/phoenix/commit/bec982c5b2361f8b5be99960d9239d6347a2ab86))
- **app:** style encapsulation for components ([e247c33](https://github.com/9inpachi/phoenix/commit/e247c3310a7be95c9d5b15492419dc54a6f11a89))

### Features

- **app:** theming support for phoenix-ui-components ([aebf6ed](https://github.com/9inpachi/phoenix/commit/aebf6ed707d8605ba51ad40fa9085925160e7ce7))
- **app:** yet another MAJOR refactoring ([1261358](https://github.com/9inpachi/phoenix/commit/1261358df183cf8fe83ccd0f8866a558a0d30221))

## <small>1.0.2 (2020-10-05)</small>

- Complete deployment set up ([399ac77](https://github.com/HSF/phoenix/commit/399ac77))

## 1.0.1 (2020-10-05)

**Note:** Version bump only for package phoenix-app
