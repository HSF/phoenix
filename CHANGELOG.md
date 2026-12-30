# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [4.2.4-alpha.0](https://github.com/HSF/phoenix/compare/v4.2.3...v4.2.4-alpha.0) (2026-12-30)


### Bug Fixes

* **app:** show 0 to 200 GeV in the ATLAS masterclass histogram ([74c6c04](https://github.com/HSF/phoenix/commit/74c6c04378affdef541db34bface3c0ef0df561e))
* **event-display:** account for canvas offset in SelectionManager raycasting ([#1273](https://github.com/HSF/phoenix/issues/1273)) ([#1278](https://github.com/HSF/phoenix/issues/1278)) ([74f9a2a](https://github.com/HSF/phoenix/commit/74f9a2ad402103c5af6c02d6427533f32c396efb))
* **event-display:** add each JSROOT point as a separate hit ([#1168](https://github.com/HSF/phoenix/issues/1168)) ([4dba057](https://github.com/HSF/phoenix/commit/4dba057b5a65356dc19b8c45e7d27648fb5c9f1b)), closes [#1167](https://github.com/HSF/phoenix/issues/1167)
* **event-display:** align tracks color buffer count and enable buffer reuse ([#1076](https://github.com/HSF/phoenix/issues/1076)) ([d1b2577](https://github.com/HSF/phoenix/commit/d1b257795c9dcad52de6747568096b5b8242dd25))
* **event-display:** apply custom color to line and circular hits and clean up getHits ([#1061](https://github.com/HSF/phoenix/issues/1061)) ([e46c6d7](https://github.com/HSF/phoenix/commit/e46c6d710ba0d1b5cb5105cbaa2f837e96a61076))
* **event-display:** apply cuts to muons, electrons and photons ([#1389](https://github.com/HSF/phoenix/issues/1389)) ([aeae2a0](https://github.com/HSF/phoenix/commit/aeae2a0ecf98fae4bbf890999a6143ae64e1bbac))
* **event-display:** await onXRSessionStarted in XRManager ([#1269](https://github.com/HSF/phoenix/issues/1269)) ([#1276](https://github.com/HSF/phoenix/issues/1276)) ([586b4b8](https://github.com/HSF/phoenix/commit/586b4b84114f41bac52b662b838a95ef4e4c1785))
* **event-display:** bring event data back when it is switched on after an event change ([#1300](https://github.com/HSF/phoenix/issues/1300)) ([7df6c6f](https://github.com/HSF/phoenix/commit/7df6c6f0a66661971e64dad08e848cce5ce35163))
* **event-display:** check EventInfoAuxDyn branches exist in PHYSLITELoader ([#1224](https://github.com/HSF/phoenix/issues/1224)) ([#1228](https://github.com/HSF/phoenix/issues/1228)) ([835397e](https://github.com/HSF/phoenix/commit/835397e158086592c47728b0328c6f2dc1259be0))
* **event-display:** clean up DOM input and handle cancel in loadFile ([#1079](https://github.com/HSF/phoenix/issues/1079)) ([34454fa](https://github.com/HSF/phoenix/commit/34454faf37198056ffe6d2d532a61520debc545b))
* **event-display:** color each object once when coloring at random ([#1117](https://github.com/HSF/phoenix/issues/1117)) ([d6a29ac](https://github.com/HSF/phoenix/commit/d6a29acc57e06f3fa81d824e7d73f55528e5253c)), closes [#1112](https://github.com/HSF/phoenix/issues/1112)
* **event-display:** computed the color of each calorimeter cell ([08e601b](https://github.com/HSF/phoenix/commit/08e601bb662821528057e5ebc89f7b068f91ed7c))
* **event-display:** convert JiveXML calorimeter cell energies to MeV ([#1158](https://github.com/HSF/phoenix/issues/1158)) ([e9b3a20](https://github.com/HSF/phoenix/commit/e9b3a209206d80bec5b195d33c6dcf58a7f6b6ad))
* **event-display:** convert JiveXML electron, muon and photon energies to MeV ([#1154](https://github.com/HSF/phoenix/issues/1154)) ([eb162c0](https://github.com/HSF/phoenix/commit/eb162c07a9dc548e63c71f1b69747d73600f89dc))
* **event-display:** convert JiveXML MET to MeV and keep the drawn line the same length ([#1162](https://github.com/HSF/phoenix/issues/1162)) ([c198dd9](https://github.com/HSF/phoenix/commit/c198dd98ccfc9f67bd744665b9831668255c5867))
* **event-display:** convert JiveXML track d0 and z0 from cm to mm ([#1107](https://github.com/HSF/phoenix/issues/1107)) ([8e365c0](https://github.com/HSF/phoenix/commit/8e365c057b88f884c2eb4d06f1a75a2962edba2f))
* **event-display:** convert jivexml vertex positions from cm to mm ([#1067](https://github.com/HSF/phoenix/issues/1067)) ([cfff19d](https://github.com/HSF/phoenix/commit/cfff19d4293f3f302fb33bcecf5b49929b225eab))
* **event-display:** correct edm4hep cluster energy units ([#1308](https://github.com/HSF/phoenix/issues/1308)) ([cf73ab3](https://github.com/HSF/phoenix/commit/cf73ab3433f2433394020c7fca2fb9233545120e))
* **event-display:** correct edm4hep missing energy units ([845d1f2](https://github.com/HSF/phoenix/commit/845d1f2d7c5cf6dc6e0af597297530ffa26dd636))
* **event-display:** create axes in SceneManager.setAxis and guard axisLabels ([#1101](https://github.com/HSF/phoenix/issues/1101)) ([1c869d2](https://github.com/HSF/phoenix/commit/1c869d28832f607b72431b3646cddd5efc0f2426))
* **event-display:** create the 3D distance canvas on first use ([#1111](https://github.com/HSF/phoenix/issues/1111)) ([c03cb02](https://github.com/HSF/phoenix/commit/c03cb02cc1e4d7d0a24e02b5adc68de21565c24f))
* **event-display:** derive a track's d0 with the sign used in dparams ([#1325](https://github.com/HSF/phoenix/issues/1325)) ([a206527](https://github.com/HSF/phoenix/commit/a20652741c37a55f76c0b3343cbe53206c8aa132))
* **event-display:** disable clipping when loading a state saved with clipping off ([#1397](https://github.com/HSF/phoenix/issues/1397)) ([4610017](https://github.com/HSF/phoenix/commit/4610017f306e397f4442699097e0d2970570e47c)), closes [#1149](https://github.com/HSF/phoenix/issues/1149)
* **event-display:** dispose replaced OrbitControls in ControlsManager ([#1099](https://github.com/HSF/phoenix/issues/1099)) ([859f61f](https://github.com/HSF/phoenix/commit/859f61f2c62d50be9e9b04fa17bd537b55df0286))
* **event-display:** drew calorimeter cells in the chosen color ([0ee6f67](https://github.com/HSF/phoenix/commit/0ee6f67f5796a2bc3edd8fb290b141d323b00188))
* **event-display:** end extrapolated tracks on the extrapolation limit ([#1326](https://github.com/HSF/phoenix/issues/1326)) ([14e1630](https://github.com/HSF/phoenix/commit/14e1630c136bd58179c53b8dd137665f9c3a353b))
* **event-display:** end track extensions on the requested radius ([#1060](https://github.com/HSF/phoenix/issues/1060)) ([03a05c3](https://github.com/HSF/phoenix/commit/03a05c38eb526b20e348b3d2b4bc46ea389ad134))
* **event-display:** evaluate cuts for 0 values in SceneManager.collectionFilter ([#1139](https://github.com/HSF/phoenix/issues/1139)) ([#1140](https://github.com/HSF/phoenix/issues/1140)) ([cb5fd7a](https://github.com/HSF/phoenix/commit/cb5fd7afa0c6aa0a708e5481965d5d5d8e1f2a79))
* **event-display:** extend tracks all the way to the chosen radius ([#1406](https://github.com/HSF/phoenix/issues/1406)) ([af5325c](https://github.com/HSF/phoenix/commit/af5325c034b0a7d3b5791e394847d2ded02795a5))
* **event-display:** extract EDM4hep track metadata ([#1075](https://github.com/HSF/phoenix/issues/1075)) ([8768370](https://github.com/HSF/phoenix/commit/8768370b379ef59ffe7fae1fbc60f6e46bb43261))
* **event-display:** extrapolate tracks with zero q/p as straight lines ([#1073](https://github.com/HSF/phoenix/issues/1073)) ([2f9c44a](https://github.com/HSF/phoenix/commit/2f9c44ae24fec345b128d2826eca5d544b8844ee)), closes [#1060](https://github.com/HSF/phoenix/issues/1060)
* **event-display:** fall back when PHYSLITE event/run number is missing ([#1225](https://github.com/HSF/phoenix/issues/1225)) ([#1227](https://github.com/HSF/phoenix/issues/1227)) ([ebdbc86](https://github.com/HSF/phoenix/commit/ebdbc86567191e0e0204804a802be915ba0fe811))
* **event-display:** find collections that have the same name as their type ([#1404](https://github.com/HSF/phoenix/issues/1404)) ([d994a8b](https://github.com/HSF/phoenix/commit/d994a8bc4bdfdd505797f6136f41e8cb29ede4d1))
* **event-display:** finish loading when a geometry fails to load ([#1223](https://github.com/HSF/phoenix/issues/1223)) ([d1323d7](https://github.com/HSF/phoenix/commit/d1323d7f19cc087b503e86c75cb50a84ce30f397))
* **event-display:** fit a collection's cut ranges to the values they are applied to ([91d1156](https://github.com/HSF/phoenix/commit/91d1156181b3a352905a68669d3b7d14714007f2))
* **event-display:** fix TrackML truth-hit matching and sparse hitData handling ([#1096](https://github.com/HSF/phoenix/issues/1096)) ([383d1c6](https://github.com/HSF/phoenix/commit/383d1c6412dd8c3437425ca1b608ac9062649a0e))
* **event-display:** free the memory of an experiment when it is left ([#1401](https://github.com/HSF/phoenix/issues/1401)) ([a73dfc7](https://github.com/HSF/phoenix/commit/a73dfc7b36bd6a5f17562b1027dfbdc2aaf16c3b))
* **event-display:** give JiveXML muons and electrons the right charge ([#1142](https://github.com/HSF/phoenix/issues/1142)) ([f78d191](https://github.com/HSF/phoenix/commit/f78d191b6c87e3a1ebc722d6c88a09f4f54bc660))
* **event-display:** give single edm4hep calo hits a finite cell size ([#1070](https://github.com/HSF/phoenix/issues/1070)) ([791609c](https://github.com/HSF/phoenix/commit/791609c68fc42fbb00fd2f9a34db544c44c94f1d))
* **event-display:** guard against deleting last child in PhoenixMenuNode.removeChild ([#1052](https://github.com/HSF/phoenix/issues/1052)) ([e752262](https://github.com/HSF/phoenix/commit/e75226224511a1c33bdd6f798dc730ee4bd85ecc))
* **event-display:** guard Detector folder creation on !this.geomFolder in PhoenixMenuUI ([#1151](https://github.com/HSF/phoenix/issues/1151)) ([#1152](https://github.com/HSF/phoenix/issues/1152)) ([f79a257](https://github.com/HSF/phoenix/commit/f79a2577f18fe872e625f05edff32e6ebde9463a))
* **event-display:** guard empty and pos-less inputs in getPlanarCaloCells ([#1215](https://github.com/HSF/phoenix/issues/1215)) ([1c5fc9d](https://github.com/HSF/phoenix/commit/1c5fc9d0ce8b42eeb9347531af4f1ce315400999))
* **event-display:** guard empty EventHeaderCollection in Edm4hepJsonLoader ([#1220](https://github.com/HSF/phoenix/issues/1220)) ([#1231](https://github.com/HSF/phoenix/issues/1231)) ([596f295](https://github.com/HSF/phoenix/commit/596f295734dded14a5dbc11679917d91ef9bcd63))
* **event-display:** guard missing links and indices in Edm4hepJsonLoader.assignPID ([#1221](https://github.com/HSF/phoenix/issues/1221)) ([#1230](https://github.com/HSF/phoenix/issues/1230)) ([7c068b9](https://github.com/HSF/phoenix/commit/7c068b98b1205eea1ae3a8670fb94d574f89bafb))
* **event-display:** guard null geometry.boundingSphere in AnimationsManager ([#1261](https://github.com/HSF/phoenix/issues/1261)) ([#1265](https://github.com/HSF/phoenix/issues/1265)) ([1648060](https://github.com/HSF/phoenix/commit/1648060118f66c095a9626e7908f7ba75526713c))
* **event-display:** guard polar boundaries in fourMomentumFromTrack ([ec393b7](https://github.com/HSF/phoenix/commit/ec393b7e25a8eaed0a95451da30bf1c3632f6f10))
* **event-display:** guard undefined xrCamera in VRManager.moveInDirection ([#1270](https://github.com/HSF/phoenix/issues/1270)) ([#1277](https://github.com/HSF/phoenix/issues/1277)) ([0b87058](https://github.com/HSF/phoenix/commit/0b870586d8cf344242572154a0db855a1e34426c))
* **event-display:** guard zero momentum in Edm4hepJsonLoader.getMissingEnergy ([#1222](https://github.com/HSF/phoenix/issues/1222)) ([#1229](https://github.com/HSF/phoenix/issues/1229)) ([64d155d](https://github.com/HSF/phoenix/commit/64d155d11e4091acd687f6689f52cd96bf9f075a))
* **event-display:** guard zero previousScale in AnimationsManager jet tween ([#1263](https://github.com/HSF/phoenix/issues/1263)) ([#1264](https://github.com/HSF/phoenix/issues/1264)) ([edc8cd1](https://github.com/HSF/phoenix/commit/edc8cd12dac8823a3f67c8089effaf8466a39954))
* **event-display:** guard zero-dimension canvas in ControlsManager ([#1219](https://github.com/HSF/phoenix/issues/1219)) ([bfe6dd8](https://github.com/HSF/phoenix/commit/bfe6dd8dc1b31a3ab0f18abff5604370ad66d081))
* **event-display:** handle 0 values and bounds in CMSLoader.getObjectCollections cuts ([#1180](https://github.com/HSF/phoenix/issues/1180)) ([#1185](https://github.com/HSF/phoenix/issues/1185)) ([e1a240c](https://github.com/HSF/phoenix/commit/e1a240c10e7798ba59814f1d793fee02e51a5678))
* **event-display:** handle empty objects, errors, and state in JSRootEventLoader ([#1213](https://github.com/HSF/phoenix/issues/1213)) ([0a48d63](https://github.com/HSF/phoenix/commit/0a48d63e4c1c4a9cacc85dc853f57a9d3cb2e42b))
* **event-display:** handle error on pending duplicate script in ScriptLoader ([#1258](https://github.com/HSF/phoenix/issues/1258)) ([#1268](https://github.com/HSF/phoenix/issues/1268)) ([b9446b5](https://github.com/HSF/phoenix/commit/b9446b5e2515822b347642f905a61c0fde9754b1))
* **event-display:** handle errors in URLOptionsManager.loadConfig ([#1360](https://github.com/HSF/phoenix/issues/1360)) ([#1381](https://github.com/HSF/phoenix/issues/1381)) ([033a3e7](https://github.com/HSF/phoenix/commit/033a3e71c2fac92fc6b0fa64f9fea53f8fd783ff))
* **event-display:** handle JiveXML whitespace, empty tags, and missing Event ([#1210](https://github.com/HSF/phoenix/issues/1210)) ([0abbe25](https://github.com/HSF/phoenix/commit/0abbe25c5b30201822b9e0ef18a03cf7cf3f3219))
* **event-display:** highlight tracks selected from the panels ([8984e45](https://github.com/HSF/phoenix/commit/8984e457a686c5ae719e146535b17c64aa894978))
* **event-display:** ignore loaded items that are not waiting to load ([#1303](https://github.com/HSF/phoenix/issues/1303)) ([9dc5c6a](https://github.com/HSF/phoenix/commit/9dc5c6ae561f9c50fbfec8bf68de2e9cd6e867b8))
* **event-display:** ignore query strings and fragments when detecting event file types ([#1314](https://github.com/HSF/phoenix/issues/1314)) ([74bbbbe](https://github.com/HSF/phoenix/commit/74bbbbe11612cf1d78f250660eac43bfd6a3a4d1)), closes [HSF/phoenix#1312](https://github.com/HSF/phoenix/issues/1312)
* **event-display:** include energy and 4-element plane in JiveXMLLoader.getFCALCaloCells ([#1183](https://github.com/HSF/phoenix/issues/1183)) ([#1189](https://github.com/HSF/phoenix/issues/1189)) ([5e14a0b](https://github.com/HSF/phoenix/commit/5e14a0bea11a68ac928573e5a71bf60e7c1d3025))
* **event-display:** index tracks by associated ti in CMSLoader.getTracks ([#1179](https://github.com/HSF/phoenix/issues/1179)) ([#1184](https://github.com/HSF/phoenix/issues/1184)) ([3e86447](https://github.com/HSF/phoenix/commit/3e864475deff8d6460857fc87378cfd0524a7e35))
* **event-display:** initialize badTracks counters in JiveXMLLoader.getTracks ([#1182](https://github.com/HSF/phoenix/issues/1182)) ([#1188](https://github.com/HSF/phoenix/issues/1188)) ([3eb9163](https://github.com/HSF/phoenix/commit/3eb9163a1f477045b1f496247a4f8970f43980b0))
* **event-display:** iterate hit points by 1 in JSRootEventLoader.getHit ([#1133](https://github.com/HSF/phoenix/issues/1133)) ([#1134](https://github.com/HSF/phoenix/issues/1134)) ([703fdbb](https://github.com/HSF/phoenix/commit/703fdbb270d4e0b7914f0dd09cd6b5e38c59d6fc))
* **event-display:** keep a cut's default range over clone and save/load ([#1037](https://github.com/HSF/phoenix/issues/1037)) ([9ae1430](https://github.com/HSF/phoenix/commit/9ae143076153fed1708fd6e17f863fa2afae572e)), closes [#1036](https://github.com/HSF/phoenix/issues/1036)
* **event-display:** keep a track's default chi2 and dof when JiveXML omits them ([#1128](https://github.com/HSF/phoenix/issues/1128)) ([6125058](https://github.com/HSF/phoenix/commit/61250585771c90c25c2ef5e66d25c52a9320d72e))
* **event-display:** keep cuts missing from a loaded state registered ([#1205](https://github.com/HSF/phoenix/issues/1205)) ([044b8bc](https://github.com/HSF/phoenix/commit/044b8bc41c1d290fffff36f2538216d5c4398864))
* **event-display:** keep jivexml backward track theta and charge ([#1041](https://github.com/HSF/phoenix/issues/1041)) ([09d2610](https://github.com/HSF/phoenix/commit/09d26105a5ebc00f5b82916c21798c87ee008702))
* **event-display:** keep notifying listeners after self-unsubscription ([#1315](https://github.com/HSF/phoenix/issues/1315)) ([e59f016](https://github.com/HSF/phoenix/commit/e59f016445c18915b6db435b1e5a0d436968d8dc)), closes [HSF/phoenix#1313](https://github.com/HSF/phoenix/issues/1313)
* **event-display:** keep slider bounds fitted to the loaded event ([9cf6cce](https://github.com/HSF/phoenix/commit/9cf6cce4b957253b76953fc8f6bf9f4b73488d65))
* **event-display:** keep the camera still during pauses in session replays ([#1373](https://github.com/HSF/phoenix/issues/1373)) ([0659669](https://github.com/HSF/phoenix/commit/0659669afebc93932fa59910982cc447a06c9901))
* **event-display:** keep the clipping state in step with Shift+C ([#1284](https://github.com/HSF/phoenix/issues/1284)) ([0bc0756](https://github.com/HSF/phoenix/commit/0bc075635d734a4ede4cb3e4ec7495276f9d6f9b))
* **event-display:** keep the cut controls on the current event's cuts ([#1387](https://github.com/HSF/phoenix/issues/1387)) ([b221d62](https://github.com/HSF/phoenix/commit/b221d6263f896d2a58f2ba31d6d69070166a4605))
* **event-display:** keep the theme state so Shift+T toggles both ways ([#1115](https://github.com/HSF/phoenix/issues/1115)) ([fb84272](https://github.com/HSF/phoenix/commit/fb84272a45d3a0fe2e644fd3880562aec94266db))
* **event-display:** kept values equal to the lower bound of a cut ([#1105](https://github.com/HSF/phoenix/issues/1105)) ([1b0b262](https://github.com/HSF/phoenix/commit/1b0b2620944490d3e36512416333d99f03bf6624))
* **event-display:** load a JiveXML file from the URL with any event loader ([#1288](https://github.com/HSF/phoenix/issues/1288)) ([3de4c78](https://github.com/HSF/phoenix/commit/3de4c7858bd19d4fddb38ceb91e61cbb309b3093))
* **event-display:** load a zip file from the URL without a type ([#1090](https://github.com/HSF/phoenix/issues/1090)) ([f12908e](https://github.com/HSF/phoenix/commit/f12908e38211b2c04e9e340ee60fc395b5fadaef)), closes [#1040](https://github.com/HSF/phoenix/issues/1040)
* **event-display:** load the last point of ROOT tracks ([#1290](https://github.com/HSF/phoenix/issues/1290)) ([0a57c66](https://github.com/HSF/phoenix/commit/0a57c66d14e67dde786dc180b529a13a7b902924))
* **event-display:** offer a pt cut for muons, photons and electrons ([#1448](https://github.com/HSF/phoenix/issues/1448)) ([d8f36d9](https://github.com/HSF/phoenix/commit/d8f36d9b7578926406235051a1fb9e12820dfbaa))
* **event-display:** offer et and pt cuts for jets ([#1080](https://github.com/HSF/phoenix/issues/1080)) ([b9d68dd](https://github.com/HSF/phoenix/commit/b9d68ddbcc58bdb255ffc282668661374b82a132)), closes [#350](https://github.com/HSF/phoenix/issues/350)
* **event-display:** offer the recording when a session hits its limit ([#1348](https://github.com/HSF/phoenix/issues/1348)) ([32da323](https://github.com/HSF/phoenix/commit/32da323bc436d0179b6acce0d025599450104f46))
* **event-display:** only load the requested event from an ig archive ([#1206](https://github.com/HSF/phoenix/issues/1206)) ([63a7b5e](https://github.com/HSF/phoenix/commit/63a7b5eb771d9dc1747762553fc7f74fb606bd98))
* **event-display:** order TrackML track points along the particle path ([#1301](https://github.com/HSF/phoenix/issues/1301)) ([1e77cff](https://github.com/HSF/phoenix/commit/1e77cffae5dee1145437c5c479d851b9ead7c314))
* **event-display:** place edm4hep track states at their impact parameters ([#1078](https://github.com/HSF/phoenix/issues/1078)) ([8026f6e](https://github.com/HSF/phoenix/commit/8026f6e48b8a4a98fb3e642e2f46acd107262c71))
* **event-display:** preserve direction for negative-z calo positions ([#1085](https://github.com/HSF/phoenix/issues/1085)) ([e3fbc7e](https://github.com/HSF/phoenix/commit/e3fbc7eb212dbd758130eb8c832d35571ff1315c))
* **event-display:** preserve duplicate zip event names ([#1350](https://github.com/HSF/phoenix/issues/1350)) ([fc1425c](https://github.com/HSF/phoenix/commit/fc1425cbb3684b8a211a7ec2a76cd2ba41feca1e))
* **event-display:** preserve large TrackML particle IDs ([#1439](https://github.com/HSF/phoenix/issues/1439)) ([a6d7b3d](https://github.com/HSF/phoenix/commit/a6d7b3d7dc906b3efedf694d564ae67bbc3ec91d)), closes [#1438](https://github.com/HSF/phoenix/issues/1438)
* **event-display:** preserve literal '+' in URL view state Base64 payloads ([#1295](https://github.com/HSF/phoenix/issues/1295)) ([a311e14](https://github.com/HSF/phoenix/commit/a311e144009185c78ceeb4ee116ce73648cfb114))
* **event-display:** preserve negative-z direction in PhoenixObjects.getCaloPosition ([#1135](https://github.com/HSF/phoenix/issues/1135)) ([#1136](https://github.com/HSF/phoenix/issues/1136)) ([41a1272](https://github.com/HSF/phoenix/commit/41a1272408501ced2c86a7c11abb95aef185626a))
* **event-display:** preserve saved label target types ([#1069](https://github.com/HSF/phoenix/issues/1069)) ([62393d0](https://github.com/HSF/phoenix/commit/62393d020025951a72e419937e8ff027deb7b929)), closes [#1066](https://github.com/HSF/phoenix/issues/1066)
* **event-display:** preserve SELECTED state in EffectsManager.setHoverOutline ([#1259](https://github.com/HSF/phoenix/issues/1259)) ([#1267](https://github.com/HSF/phoenix/issues/1267)) ([5fbaf9d](https://github.com/HSF/phoenix/commit/5fbaf9d594d33d51bce48386d2a5dea00bee9492))
* **event-display:** preserve text selection in contenteditable elements during event navigation ([#1322](https://github.com/HSF/phoenix/issues/1322)) ([5ebfc2b](https://github.com/HSF/phoenix/commit/5ebfc2b569c9b45f25dc6eb1a804fcec2df2adf9))
* **event-display:** preserve Vector3 instances in RungeKutta.propagate ([#1274](https://github.com/HSF/phoenix/issues/1274)) ([#1279](https://github.com/HSF/phoenix/issues/1279)) ([648aac2](https://github.com/HSF/phoenix/commit/648aac2a31d513cae6d3862f425c2558c5c575fb))
* **event-display:** preserve zero values in calculateTrackParams ([#1053](https://github.com/HSF/phoenix/issues/1053)) ([d046531](https://github.com/HSF/phoenix/commit/d0465316fb9b178d42c27c862aa1de966f41af1d))
* **event-display:** re-apply collectionFilter when resetting cuts for instanced CaloCells ([896ac86](https://github.com/HSF/phoenix/commit/896ac869c7a3ff8bdd83db13e7ff5a19202cdf81))
* **event-display:** read session replays from URL fragments ([debd202](https://github.com/HSF/phoenix/commit/debd2029dd7976151feb41b089f652cf430e47d8))
* **event-display:** read session replays from URL fragments ([c1cef36](https://github.com/HSF/phoenix/commit/c1cef36a283fd6ffc899477825e7da052527960b))
* **event-display:** read session replays from URL fragments ([072c84b](https://github.com/HSF/phoenix/commit/072c84b586d81338de6ed3f70538e7511853e8f4))
* **event-display:** read the TILE cell collection in the JiveXML loader ([#1156](https://github.com/HSF/phoenix/issues/1156)) ([5521271](https://github.com/HSF/phoenix/commit/5521271bd1a5e426fc9f9d66b664fe478a862052))
* **event-display:** read zipped autoloader events with JSZip only ([#1091](https://github.com/HSF/phoenix/issues/1091)) ([9121e34](https://github.com/HSF/phoenix/commit/9121e349b2f7f4fb289d42c8630080b795fe5832))
* **event-display:** refresh a fixed overlay with the new event as a snapshot ([#1077](https://github.com/HSF/phoenix/issues/1077)) ([613bb29](https://github.com/HSF/phoenix/commit/613bb29cc298a96d74ece99e46c690100fa61de1)), closes [#468](https://github.com/HSF/phoenix/issues/468) [#468](https://github.com/HSF/phoenix/issues/468)
* **event-display:** release resources when removing labels ([#1051](https://github.com/HSF/phoenix/issues/1051)) ([b2ae182](https://github.com/HSF/phoenix/commit/b2ae18218b6d63addbcb9b5c9abf253d00e450d2))
* **event-display:** relocate misplaced EventAutoloader files and fix syntax error ([#1064](https://github.com/HSF/phoenix/issues/1064)) ([4cf4a57](https://github.com/HSF/phoenix/commit/4cf4a57d2cefde7d1f0b2981a0ecebc7db0fc0db))
* **event-display:** remove extra array wrapper from TrackmlLoader Hits.Reconstructed ([#1181](https://github.com/HSF/phoenix/issues/1181)) ([#1187](https://github.com/HSF/phoenix/issues/1187)) ([3d3641b](https://github.com/HSF/phoenix/commit/3d3641bd4b2e744bd64015ec7a4c1d1494881499))
* **event-display:** reset lastSample on SessionRecorder.start ([#1275](https://github.com/HSF/phoenix/issues/1275)) ([#1280](https://github.com/HSF/phoenix/issues/1280)) ([056a21c](https://github.com/HSF/phoenix/commit/056a21cd7a3921f69f75df233efa2b0d2d9d9bba))
* **event-display:** resolve geometry names in EventDisplay.loadSceneConfiguration ([#1146](https://github.com/HSF/phoenix/issues/1146)) ([#1147](https://github.com/HSF/phoenix/issues/1147)) ([278f602](https://github.com/HSF/phoenix/commit/278f6027b4bfce129d912aefbada88ac8faf5778))
* **event-display:** respect cms track endpoint directions ([#1309](https://github.com/HSF/phoenix/issues/1309)) ([87876a5](https://github.com/HSF/phoenix/commit/87876a5e75b277427284dcb73dd08377d2ff82ca))
* **event-display:** restore a clipping angle of 0 when loading a saved state ([#1144](https://github.com/HSF/phoenix/issues/1144)) ([d303825](https://github.com/HSF/phoenix/commit/d30382525781a9648ba5bc8b34a9b1b206fc6f38))
* **event-display:** restore cell color when disabling selection ([#1045](https://github.com/HSF/phoenix/issues/1045)) ([4fbd379](https://github.com/HSF/phoenix/commit/4fbd3790aa79573018ca3b4c29b9a22b9309b1f0))
* **event-display:** return extrapolated tracks in RKHelper.getTracksWithRungeKutta ([#1190](https://github.com/HSF/phoenix/issues/1190)) ([#1200](https://github.com/HSF/phoenix/issues/1200)) ([eba102d](https://github.com/HSF/phoenix/commit/eba102d487a4e74fb44717b400f6d2a301864aba))
* **event-display:** scale EDM4hep IP d0/z0 to display units ([#1083](https://github.com/HSF/phoenix/issues/1083)) ([06166b9](https://github.com/HSF/phoenix/commit/06166b9427ba08a5d8d2593652abaf45e04cc202))
* **event-display:** scale the length of calo cells instead of moving them ([#1204](https://github.com/HSF/phoenix/issues/1204)) ([86e0772](https://github.com/HSF/phoenix/commit/86e0772be3c409bf67b7163fe8044d6f98cb01f0))
* **event-display:** set SessionManager state to paused on loadFromJsonText ([#1362](https://github.com/HSF/phoenix/issues/1362)) ([#1379](https://github.com/HSF/phoenix/issues/1379)) ([b005a8a](https://github.com/HSF/phoenix/commit/b005a8a0df7f3504389ccca91c45bf9b6cf46698))
* **event-display:** set up VR controls only after the session starts ([#1304](https://github.com/HSF/phoenix/issues/1304)) ([688ac82](https://github.com/HSF/phoenix/commit/688ac820731cf1af6a37de2b375e79fdaa1ce9ae)), closes [#1121](https://github.com/HSF/phoenix/issues/1121)
* **event-display:** skip colorMenu.setValue when collectionColor is omitted ([#1363](https://github.com/HSF/phoenix/issues/1363)) ([#1378](https://github.com/HSF/phoenix/issues/1378)) ([b56c67e](https://github.com/HSF/phoenix/commit/b56c67e2ae497103350453d75fdb7827289dc1ad))
* **event-display:** skip cube allocation for non-finite calo positions ([#1217](https://github.com/HSF/phoenix/issues/1217)) ([5882a67](https://github.com/HSF/phoenix/commit/5882a67f9348c813372d73d2ecfbe091ae814ddb))
* **event-display:** skip directory entries in readZipFile ([#1359](https://github.com/HSF/phoenix/issues/1359)) ([#1382](https://github.com/HSF/phoenix/issues/1382)) ([7b76d50](https://github.com/HSF/phoenix/commit/7b76d5014d34f03ad8b687fedcb82631ab0f3daa))
* **event-display:** skip disposing fallback geometries in ImportManager ([#1260](https://github.com/HSF/phoenix/issues/1260)) ([#1266](https://github.com/HSF/phoenix/issues/1266)) ([ed11538](https://github.com/HSF/phoenix/commit/ed1153835ad64f10f7819822f031ea8c079a233c))
* **event-display:** skip saved labels without a current target ([#1063](https://github.com/HSF/phoenix/issues/1063)) ([887133e](https://github.com/HSF/phoenix/commit/887133ed05c2d5a03af79352f112ea9f74cbbe32))
* **event-display:** start extrapolated tracks at their d0/z0 perigee ([#1106](https://github.com/HSF/phoenix/issues/1106)) ([1f2a2d3](https://github.com/HSF/phoenix/commit/1f2a2d315efa821a294a947d5da62ffcc669041b))
* **event-display:** stop animations overriding cut and label visibility ([#1038](https://github.com/HSF/phoenix/issues/1038)) ([278edde](https://github.com/HSF/phoenix/commit/278eddea2baa6d765e5b3a3a1c3200239b81fd25))
* **event-display:** stop emitting autoloader events after stop() ([#1087](https://github.com/HSF/phoenix/issues/1087)) ([bddfc8a](https://github.com/HSF/phoenix/commit/bddfc8abf287ca0fd1620c9009350e28955e0a3a)), closes [#1086](https://github.com/HSF/phoenix/issues/1086)
* **event-display:** stop loading an experiment when it is left ([#1399](https://github.com/HSF/phoenix/issues/1399)) ([e4a4133](https://github.com/HSF/phoenix/commit/e4a41334fcb392fd2b0d680e788038a73edd8fea))
* **event-display:** support 1D linkedTracks in colorTracksByVertex ([#1074](https://github.com/HSF/phoenix/issues/1074)) ([c4aaeb9](https://github.com/HSF/phoenix/commit/c4aaeb93b22c3b0e279f68ce717c50edd5b75006))
* **event-display:** use valid colors for edm4hep overlay and secondary hits ([#1068](https://github.com/HSF/phoenix/issues/1068)) ([df9692b](https://github.com/HSF/phoenix/commit/df9692b34849a53b36f9a9c717661a273ba3708e))
* give a track's tube and line the same color in collectionColorRandom ([#1132](https://github.com/HSF/phoenix/issues/1132)) ([31d00df](https://github.com/HSF/phoenix/commit/31d00df609fbe30f85f94380714e7e9a1d4b64a3)), closes [#1112](https://github.com/HSF/phoenix/issues/1112)
* **loaders:** convert EDM4hep jet energies to MeV ([#1445](https://github.com/HSF/phoenix/issues/1445)) ([54c68ab](https://github.com/HSF/phoenix/commit/54c68ab2d0dbf02d5c5838f5bc420cf4e065adef)), closes [#1443](https://github.com/HSF/phoenix/issues/1443)
* **loaders:** handle missing tracker hits and fallback to track states in edm4hep loader ([#1029](https://github.com/HSF/phoenix/issues/1029)) ([3fdcac2](https://github.com/HSF/phoenix/commit/3fdcac28219f16b6a41fc8751c796e621362bf2c))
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
* **event-display:** add a line width scale option to track collections ([#1072](https://github.com/HSF/phoenix/issues/1072)) ([9722ada](https://github.com/HSF/phoenix/commit/9722ada3ba1a6d1eef5d1f6f02fa20094020787f)), closes [#1071](https://github.com/HSF/phoenix/issues/1071) [#666](https://github.com/HSF/phoenix/issues/666)
* **event-display:** add per-cut reset button in PhoenixMenuUI ([#1239](https://github.com/HSF/phoenix/issues/1239)) ([#1246](https://github.com/HSF/phoenix/issues/1246)) ([5d44522](https://github.com/HSF/phoenix/commit/5d445224c9fd205261291e0e4cde6781fb079997))
* **event-display:** allow excluding individual geometries from slicing ([#1055](https://github.com/HSF/phoenix/issues/1055)) ([#1065](https://github.com/HSF/phoenix/issues/1065)) ([61920a2](https://github.com/HSF/phoenix/commit/61920a2c038310007075ed1769c804964677ddd4))
* **event-display:** allow restoring removed geometries from detector configuration ([#1058](https://github.com/HSF/phoenix/issues/1058)) ([b489cc3](https://github.com/HSF/phoenix/commit/b489cc3db8028d1e59998cbb58c8dd646d8291b2))
* **event-display:** include the overlay view in pictures ([#1082](https://github.com/HSF/phoenix/issues/1082)) ([841943b](https://github.com/HSF/phoenix/commit/841943b8173c7b12b61562bcb82d31e3408a7cd6)), closes [#539](https://github.com/HSF/phoenix/issues/539)
* **event-display:** load zipped version of event data in a generic way ([#441](https://github.com/HSF/phoenix/issues/441)) ([#1040](https://github.com/HSF/phoenix/issues/1040)) ([8e8761a](https://github.com/HSF/phoenix/commit/8e8761a53cb3fc38d709ad6cd46b99cb29182898))
* **jets:** accept pt as the jet magnitude ([#1047](https://github.com/HSF/phoenix/issues/1047)) ([236b3c4](https://github.com/HSF/phoenix/commit/236b3c4d584052662b1bf5d364eda12f79f50ca4)), closes [#350](https://github.com/HSF/phoenix/issues/350)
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
* **event-display:** keep a collection's color over a save and load ([#1025](https://github.com/HSF/phoenix/issues/1025)) ([a066d32](https://github.com/HSF/phoenix/commit/a066d32dacf237ac6464e4cfb2958e98660d4638)), closes [#1023](https://github.com/HSF/phoenix/issues/1023)
* **event-display:** menu node undefined toggle state ([#1024](https://github.com/HSF/phoenix/issues/1024)) ([1797365](https://github.com/HSF/phoenix/commit/17973651f4845c8fd0223fbd31ae88577201fd92)), closes [#1022](https://github.com/HSF/phoenix/issues/1022)


### Features

* add in-browser histogram panel using jsroot ([#840](https://github.com/HSF/phoenix/issues/840)) ([#843](https://github.com/HSF/phoenix/issues/843)) ([e9e9945](https://github.com/HSF/phoenix/commit/e9e99451f1bd0d827b91aecece83e614189666e8))
* **event-display:** put "Color by" first and color at random from a seed ([#1026](https://github.com/HSF/phoenix/issues/1026)) ([a9c339e](https://github.com/HSF/phoenix/commit/a9c339ed8c16c60f19a8e813deb66c5bea4580b7)), closes [#1023](https://github.com/HSF/phoenix/issues/1023)





## [4.2.2](https://github.com/HSF/phoenix/compare/v4.2.1...v4.2.2) (2026-09-10)


### Bug Fixes

* **event-display:** jivexml not reading charge correctly ([#1019](https://github.com/HSF/phoenix/issues/1019)) ([d7ba11e](https://github.com/HSF/phoenix/commit/d7ba11e8d63b117e9393c9f6d8d174e71f81b562))





## [4.2.1](https://github.com/HSF/phoenix/compare/v4.2.0...v4.2.1) (2026-09-10)


### Bug Fixes

* **ui-components,event-display:** declare imported deps, drop dead ones ([#1018](https://github.com/HSF/phoenix/issues/1018)) ([6bb3bb7](https://github.com/HSF/phoenix/commit/6bb3bb765daf691b77db94d5e72c047603dde793)), closes [#1017](https://github.com/HSF/phoenix/issues/1017)





# [4.2.0](https://github.com/HSF/phoenix/compare/v4.1.0...v4.2.0) (2026-09-10)


### Bug Fixes

* **app:** Fix/sync config to gui ([#996](https://github.com/HSF/phoenix/issues/996)) ([4be833a](https://github.com/HSF/phoenix/commit/4be833ae58750486d4473569820c0809d2ee5329)), closes [#ff0000](https://github.com/HSF/phoenix/issues/ff0000)
* **ci:** deploy PR previews for pull requests from forks ([#995](https://github.com/HSF/phoenix/issues/995)) ([4aca140](https://github.com/HSF/phoenix/commit/4aca1401571b349cac9e457fd8b34ac9628d4999))
* **ci:** revert dev deploy domain to phoenix-dev2.surge.sh ([#981](https://github.com/HSF/phoenix/issues/981)) ([1fb2b1c](https://github.com/HSF/phoenix/commit/1fb2b1c68bac42e7033b3e461d75e41041be6d9a))
* **ci:** use github-script for deployments and fix deploy outputs ([#982](https://github.com/HSF/phoenix/issues/982)) ([58ebc0d](https://github.com/HSF/phoenix/commit/58ebc0d61ee6aa09c8106a2631c320639728e79f))
* **event-display:**  fix another issue from jsroot 7.11 ([f0deea0](https://github.com/HSF/phoenix/commit/f0deea0054bda748f95ce19e948dff2fe0e58142))
* **event-display,app:** add explicit licence files ([3b86cd2](https://github.com/HSF/phoenix/commit/3b86cd283681cfc60238e0384fb093b48dcd58fc))
* **event-display:** clean up XR session listener on session end ([#1000](https://github.com/HSF/phoenix/issues/1000)) ([b2044fc](https://github.com/HSF/phoenix/commit/b2044fc5c9bfa1349ab8292291e78ac86be8ef06)), closes [#999](https://github.com/HSF/phoenix/issues/999)
* **event-display:** correct anglesAreSane docs and test argument order ([#986](https://github.com/HSF/phoenix/issues/986)) ([e4462d5](https://github.com/HSF/phoenix/commit/e4462d518f559d96c078cc8b1e101e05144f9038))
* **event-display:** drop pending state changes on cleanup ([#1014](https://github.com/HSF/phoenix/issues/1014)) ([85b4968](https://github.com/HSF/phoenix/commit/85b4968dbd6462b36dfd2a23867cc5237cdcec27))
* **event-display:** handle malformed JSON in user-loaded files ([#994](https://github.com/HSF/phoenix/issues/994)) ([fab6a00](https://github.com/HSF/phoenix/commit/fab6a002975a79845ae8724dd92cfcaa5c42d783)), closes [#991](https://github.com/HSF/phoenix/issues/991)
* **event-display:** keep labels visible when an animation cannot run ([#1010](https://github.com/HSF/phoenix/issues/1010)) ([e1b8806](https://github.com/HSF/phoenix/commit/e1b880691a055970d1708b92dbb81bc54349eb45))
* **event-display:** keep loading a state after an option it names is gone ([#997](https://github.com/HSF/phoenix/issues/997)) ([527ab17](https://github.com/HSF/phoenix/commit/527ab1705c0de703f6f828068fd85d4c99fef81f))
* **event-display:** keep loading a zip when one JSON entry is malformed ([#1004](https://github.com/HSF/phoenix/issues/1004)) ([d641cf0](https://github.com/HSF/phoenix/commit/d641cf01b8677ca6bea7bf620d88af15eb885075)), closes [#994](https://github.com/HSF/phoenix/issues/994) [#991](https://github.com/HSF/phoenix/issues/991) [#1003](https://github.com/HSF/phoenix/issues/1003)
* **event-display:** make cartesian grid work at non-default scales ([#988](https://github.com/HSF/phoenix/issues/988)) ([9988d88](https://github.com/HSF/phoenix/commit/9988d88c9edccf843b414f81c7a83a3a194fc431)), closes [#987](https://github.com/HSF/phoenix/issues/987)
* **event-display:** stop leaking a contextmenu listener per grid shift ([#1002](https://github.com/HSF/phoenix/issues/1002)) ([d0633d0](https://github.com/HSF/phoenix/commit/d0633d002bdb7072917a718c5f30f26b712470ac)), closes [#1001](https://github.com/HSF/phoenix/issues/1001)
* **event-display:** stop VR movement when the session ends mid-press ([#1008](https://github.com/HSF/phoenix/issues/1008)) ([596fe7a](https://github.com/HSF/phoenix/commit/596fe7a104a3e1b90b0614f40d0861243d99d7df))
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
* **color-manager:** preserve manually-set vertex colors in Color by Vertex ([e50ee6a](https://github.com/HSF/phoenix/commit/e50ee6aa1430172f8a2bc6a9c7494f33acbc8ce3))
* **event-display:** fix track 'Color by' when loading JSON with linked tracks after one without ([#978](https://github.com/HSF/phoenix/issues/978)) ([f27eded](https://github.com/HSF/phoenix/commit/f27eded89113ffd7b0c64eb7304a1d2b3c96f5ca))
* **event-display:** make track "Color by" options work ([62d129a](https://github.com/HSF/phoenix/commit/62d129ae4f40b3ef356e4c43e27ea9f59b4b60ab)), closes [#948](https://github.com/HSF/phoenix/issues/948) [#948](https://github.com/HSF/phoenix/issues/948)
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
* **event-display:** allow vertices to be linked to different track types ([#977](https://github.com/HSF/phoenix/issues/977)) ([ad2d08a](https://github.com/HSF/phoenix/commit/ad2d08a86acc828daf962ad54bc360d2054f857a))
* **event-display:** refactor handling of unsafe collection names ([e6a583c](https://github.com/HSF/phoenix/commit/e6a583ccaf2738d46772949effc12427406f8899))
* **io-options-dialog:** wire NotificationService to surface IO errors as toasts ([e6fde5e](https://github.com/HSF/phoenix/commit/e6fde5e480f2b27dc76417c02576941fdfe62326))
* **notification-toast:** add NotificationToastComponent to display service notifications via MatSnackBar (WA1 Step 3) ([c44c050](https://github.com/HSF/phoenix/commit/c44c05070d3211b350e8c6b096955189f1b57cad))
* **ui:** add shortcuts dialog and enable independent drag ([d8e8803](https://github.com/HSF/phoenix/commit/d8e880382ebc38c63b6bdf859478a49744780971))
* **ui:** show collection options as a compact icon toolbar ([3e937cb](https://github.com/HSF/phoenix/commit/3e937cbcedfe8ed4f7981316a904f4dc706ee9ff))


### Performance Improvements

* **loaders:** optimize PHYSLITE memory allocation and array parsing ([6f3bf38](https://github.com/HSF/phoenix/commit/6f3bf3879107c39ebf17d89de666d29ad691b0bf))





## [4.0.1](https://github.com/HSF/phoenix/compare/v4.0.0...v4.0.1) (2026-06-06)

**Note:** Version bump only for package root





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
* clear selections before track extension to prevent stale outlines ([594e3e8](https://github.com/HSF/phoenix/commit/594e3e845c6c6893b8bfb0542aa5f399275aa55d))
* convert makeRequest() to async/await with proper error propagation ([8b770da](https://github.com/HSF/phoenix/commit/8b770dae39bd153d47a5c99d4c6b400eb1b7c201)), closes [#847](https://github.com/HSF/phoenix/issues/847)
* correct stretch rendering logic, remove crop offsets, proper viewOffset and aspect handling ([1b836b3](https://github.com/HSF/phoenix/commit/1b836b3d28c2687cb4668cb8754207bd12a6a9e1))
* correct Stretch screenshot aspect ratio & restore camera aspect ([5a1662c](https://github.com/HSF/phoenix/commit/5a1662c2d59e993bb93a45a6e609d7738c8253dd))
* correct viewOffset typing to resolve TS2349 error ([07e9fc1](https://github.com/HSF/phoenix/commit/07e9fc1c06d5d76e010e004b43164a8458e20ba2))
* deduplicate three.js instance bundled by jsroot ([8e13cbc](https://github.com/HSF/phoenix/commit/8e13cbcf774bf3f6479f852fcce2b3217bc1991a)), closes [#655](https://github.com/HSF/phoenix/issues/655)
* dispose intermediate geometries after merging ([ad79b44](https://github.com/HSF/phoenix/commit/ad79b4421bd1a798796022178fef88769e5dab45))
* dispose WebGL renderers and revoke blob URLs to prevent resource leaks ([a59b067](https://github.com/HSF/phoenix/commit/a59b06747cdccabad6f8872c303eb5e41a3c3ae7)), closes [#845](https://github.com/HSF/phoenix/issues/845)
* dispose WebGL resources and event listeners on cleanup ([b7cd200](https://github.com/HSF/phoenix/commit/b7cd20090bf865887e58d6ee1a71109be3ea4dfe))
* **effects-manager:** sync selection outlines with object transforms ([cf02404](https://github.com/HSF/phoenix/commit/cf02404061e856b75cfc691ca2e6fdc753c18679))
* **event-display:** a patch to a typo ([90db004](https://github.com/HSF/phoenix/commit/90db0045a8bbd44d3b98b5b6ba5c636aa1ff62a3))
* exclude generated docs from ESLint to fix release build ([ca4c63b](https://github.com/HSF/phoenix/commit/ca4c63b7822640ec76e82067394d7dd25a60550c))
* **gltf:** dispose intermediate geometries after merge ([c50d18b](https://github.com/HSF/phoenix/commit/c50d18bede95c61e8a60e8e6e2a18416c2032f45))
* hide eta-phi panel button on LHCb section ([4f0c25c](https://github.com/HSF/phoenix/commit/4f0c25cc6e0bd5cdd7473448bb9aaad7ac276149))
* hide labels during animations until event objects fully appear ([efd4e3e](https://github.com/HSF/phoenix/commit/efd4e3e8756fcf63a76dca9036c2b7f92adfbd06))
* ignore generated docs in eslint ([c0dc65f](https://github.com/HSF/phoenix/commit/c0dc65f2fe39ca7e403f8a0494c1374536018957))
* **import-manager:** dispose intermediate geometries after GLTF merge ([2d4fb93](https://github.com/HSF/phoenix/commit/2d4fb93a34d55c7f4c6951c66a8d35d183b9f0d8))
* initialize callback functions + update Docker install step to fix CI ([4a6d799](https://github.com/HSF/phoenix/commit/4a6d7998ce4cb4d947e2f127cd4bb737fd6b8672))
* initialize callbacks + update Dockerfile base image to fix CI ([e86b35d](https://github.com/HSF/phoenix/commit/e86b35dc4bb9d279d160f2739605fe2c9e9bf9b5))
* **io-options-dialog:** add try/catch for JSON parse errors with user feedback ([#842](https://github.com/HSF/phoenix/issues/842)) ([d77601f](https://github.com/HSF/phoenix/commit/d77601fdab3c90430d949cf83d74c9d772b8a960))
* **jivexml:** prevent crash on missing XML tags in vertex parsing ([2752bb8](https://github.com/HSF/phoenix/commit/2752bb849da4dde90b90926bb4a7097d998a71f7))
* **make-picture:** remove outdated size check for tiled screenshots ([6d7a5f0](https://github.com/HSF/phoenix/commit/6d7a5f04eaad59866761437d27e0f6f873fbc438))
* **phoenix-objects:** guard against undefined track.pos ([35d496f](https://github.com/HSF/phoenix/commit/35d496f4f2f3bda4f145b087267836728ef99ab1))
* preserve main renderer during cleanup to prevent disposed-renderer reuse ([4cdb72a](https://github.com/HSF/phoenix/commit/4cdb72ac79f9874257f9267870b7d2f3ba9d83c4))
* python install and node-gyp python3 path for CI ([82e5612](https://github.com/HSF/phoenix/commit/82e5612df0e17d0931e69f06e5b8abfdf68be09b))
* re-apply collection cuts after event switch and clear registry on rebuild ([4683c91](https://github.com/HSF/phoenix/commit/4683c91b3dfe168df04dd23443d6cf79b5823bad))
* **release:** add OIDC permissions, pin action versions, fix exports warnings ([44dd281](https://github.com/HSF/phoenix/commit/44dd281ca9e421266843a8604c8604b4f0a116aa)), closes [#851](https://github.com/HSF/phoenix/issues/851)
* **release:** use actual release version for Docker tags ([4e4c7b8](https://github.com/HSF/phoenix/commit/4e4c7b835b9aced7e641f69d2760a5afe23ae41b))
* remove checkSize and disabled logic as requested ([c9ee693](https://github.com/HSF/phoenix/commit/c9ee693eeefb9521b3dda192929514d360e934ba))
* remove unsupported --verbose flag from yarn install ([56317f2](https://github.com/HSF/phoenix/commit/56317f2688134997aa97407f7ca9607abe6cd260))
* rename RendererManager.removeControls() to removeRenderer() ([#809](https://github.com/HSF/phoenix/issues/809)) ([66a7762](https://github.com/HSF/phoenix/commit/66a7762ff9c7438eef99db115b28611c6f23538d))
* **renderer-manager:** swap renderers in class state instead of local params ([9409909](https://github.com/HSF/phoenix/commit/94099093c180253e2a4a9f096328d2c01af32b9f)), closes [#808](https://github.com/HSF/phoenix/issues/808)
* replace cypress-plugin-snapshots with @frsource/cypress-plugin-visual-regression-diff ([10b296a](https://github.com/HSF/phoenix/commit/10b296a03c710129d6d8dd293fb32a963dfba455)), closes [#733](https://github.com/HSF/phoenix/issues/733)
* replace deprecated substr() with substring() in url-options-manager\n\nReplace window.location.href.substr() with substring() and add a guard\nfor missing query string to prevent incorrect behavior when the URL\nhas no '?' character." ([ddbd110](https://github.com/HSF/phoenix/commit/ddbd110cc72805b424655a47e3088877819af7f6))
* replace hardcoded column exclusion list with configurable Input ([c693972](https://github.com/HSF/phoenix/commit/c6939727c9a80891f5d58fe1e31933bcf214d7fd))
* reset callbacks and state on view transitions ([0c12096](https://github.com/HSF/phoenix/commit/0c12096a59a88a20567cb12890f8a51cd7e1dae9))
* resolve Dockerfile conflict and enable native build for lmdb ([247b909](https://github.com/HSF/phoenix/commit/247b909ac1e4474361f83fb554c2178ce2289da5))
* resolve duplicate AttributePipe and stabilize Angular 20 tests ([3646a9f](https://github.com/HSF/phoenix/commit/3646a9f4c69d098f01d8e9a79398088e1c90c539))
* restore callback typings + initialize defaults + replace python with python3 in Dockerfile ([0c41d48](https://github.com/HSF/phoenix/commit/0c41d485411ed0f297ade85e69a180948fa1e6a2))
* restore crop/stretch logic + integrate tiling safely ([cc8b764](https://github.com/HSF/phoenix/commit/cc8b76445bcc95a7c5b274a7646d437178683e07))
* restore default UI config for LHCb ([f4b4b4e](https://github.com/HSF/phoenix/commit/f4b4b4e13cc06a3d4002d40b738515e6bdbc2229))
* restore stretch aspect logic + safe TS guards ([5eddf2d](https://github.com/HSF/phoenix/commit/5eddf2d90695d022ad22ccc241bb6036c07f1ce1))
* revert rainbow selection to amber glow, improve jet and selection UX ([#839](https://github.com/HSF/phoenix/issues/839)) ([0f6da97](https://github.com/HSF/phoenix/commit/0f6da97424adb839019ff0bfcfb56ee85c2da018))
* safe camera view offset calls ([e06a9c2](https://github.com/HSF/phoenix/commit/e06a9c2facc952facf9398e87c78366dbb0366c1))
* **scene-manager:** dispose GPU resources on event switch ([ae6df4a](https://github.com/HSF/phoenix/commit/ae6df4a1a28eef1fe179f8604cb894395f0e5df7))
* **selection-manager:** prevent duplicate event listeners on re-init ([cb9daec](https://github.com/HSF/phoenix/commit/cb9daecbc62929a8c15cc32cf9e64ddef7fc09bd))
* stabilize Jest tests for Angular 20 compatibility ([3270baf](https://github.com/HSF/phoenix/commit/3270baf572dddc958aab2e56ef19d2e0376d7a32))
* **test:** make setup-jest ESLint-safe for Angular 20 ([504a131](https://github.com/HSF/phoenix/commit/504a13186f22787d1545b859a6ee9cf1d7dbf4c0))
* **three-manager:** clear selections on event switch to prevent memory leak ([1335d57](https://github.com/HSF/phoenix/commit/1335d579228b47897c0624df99bd88df599de920))
* **three-manager:** complete event listener cleanup on re-init ([a72f27b](https://github.com/HSF/phoenix/commit/a72f27bb748320148b8e9973728e9e54cba5594f))
* **ui:** clear cycle-events interval on component destroy ([8b650d5](https://github.com/HSF/phoenix/commit/8b650d5fb26a37b62b43b715f5e65921e7b66127))
* **ui:** handle FileReader errors in IO options dialog ([005e6d1](https://github.com/HSF/phoenix/commit/005e6d1c44e43a704000ca80e421e306746ce38d))
* upgrade tween.js to v25 with explicit group management ([acec46c](https://github.com/HSF/phoenix/commit/acec46ce0829545db1251f8238f4d4dc4a265622)), closes [#680](https://github.com/HSF/phoenix/issues/680)
* upgrade TypeScript to 5.7 with Jest ESM mocks ([7969ece](https://github.com/HSF/phoenix/commit/7969ece4ff3a169bb27f6cac0cb51b1188b54dfe))
* use Angular build configs for deploy scripts to avoid outputPath override ([5d5a986](https://github.com/HSF/phoenix/commit/5d5a986fbfb98d1fba4879415fa0aa32dc3c6cff))
* use distinct icon for collections info panel ([7cbb895](https://github.com/HSF/phoenix/commit/7cbb89510696e50f9bc3c4f4d73c76fa701b63e4))
* use InstancedMesh for CaloCells to prevent WebGL crash ([#474](https://github.com/HSF/phoenix/issues/474)) Signed-off-by: rx18-eng <remopanda78@gmail.com> ([766d3ba](https://github.com/HSF/phoenix/commit/766d3ba8fbd7924cc0be0c70c7495d5a52d5e85e))


### Features

* add eta-phi energy map panel ([012fb8d](https://github.com/HSF/phoenix/commit/012fb8d7a218aacc2d499d3ca4da06c7fd9e79ae))
* add event dataset browser with physics-aware filtering ([#861](https://github.com/HSF/phoenix/issues/861)) ([28a8995](https://github.com/HSF/phoenix/commit/28a8995a653579846efd50342952ff7e414d4a48))
* add EventAutoloader for live event streaming from directories/endpoints ([4b3f139](https://github.com/HSF/phoenix/commit/4b3f139bcf58d2e303f4abff4de1429d82065069))
* add masterclass panel and ATLAS masterclass landing page (closes [#835](https://github.com/HSF/phoenix/issues/835), closes [#915](https://github.com/HSF/phoenix/issues/915)) ([8a6784c](https://github.com/HSF/phoenix/commit/8a6784c649e1677bdb58cf12e750488f5fd2dfbb))
* add per-collection track extension to radius ([#177](https://github.com/HSF/phoenix/issues/177)) ([2983295](https://github.com/HSF/phoenix/commit/2983295225d25b7e3e1af448cd584f09f2dee21b))
* add PHYSLITE ROOT file loader for ATLAS Open Data ([#823](https://github.com/HSF/phoenix/issues/823)) ([d9ff993](https://github.com/HSF/phoenix/commit/d9ff993fb74309cb28d87f8dd47b8d7d23615ce4))
* add tiled screenshot rendering to support very large images ([#581](https://github.com/HSF/phoenix/issues/581)) ([67d522d](https://github.com/HSF/phoenix/commit/67d522dbc1900d01787d9b9afbf62f85d9d51ce4))
* add track kinematics panel with config-driven columns ([846edca](https://github.com/HSF/phoenix/commit/846edcab55e0d88cd356c2c3568486d51de2b282))
* add typed event data pipeline with loader registry ([901707a](https://github.com/HSF/phoenix/commit/901707ac8c233f1f0a8159b927627c8ae5d0079d))
* add URL deep linking with full view state sharing ([4124325](https://github.com/HSF/phoenix/commit/4124325e3fbdff737a5394802d1b0ca6469f75f9))
* add URL event loading with auto-refresh clean-branch([#448](https://github.com/HSF/phoenix/issues/448)) ([1b95c31](https://github.com/HSF/phoenix/commit/1b95c3166a375ba05fdad9ec9144bc538b9711fe))
* **effects-manager:** add EffectsState enum and setHoverColor() ([#886](https://github.com/HSF/phoenix/issues/886)) ([eabcdbf](https://github.com/HSF/phoenix/commit/eabcdbfd0d27ed3c3d17649c5d5880191ccfe67e))
* **event-display:** implement performant rainbow selection system with multi-object support ([bfa2705](https://github.com/HSF/phoenix/commit/bfa2705610ab081e68a1f3a8b5ba3bdb1a32620f))
* **event-display:** implement rainbow outline selection system with EdgesGeometry ([6bb0256](https://github.com/HSF/phoenix/commit/6bb0256f772fbcc2d57add191e6f422cb06f283c))
* **event-display:** migrate to controls-based architecture with dual canvas support ([b045001](https://github.com/HSF/phoenix/commit/b045001c71dd7c640ae772e94c2ab5daf79abcb5))
* make UI components configurable via UIMenuConfig ([#61](https://github.com/HSF/phoenix/issues/61)) ([09efeb8](https://github.com/HSF/phoenix/commit/09efeb8d6c4461eaeafc06176f5f070f6ce0355b))
* merge screenshot mode into make picture menu ([#540](https://github.com/HSF/phoenix/issues/540)) ([0edb178](https://github.com/HSF/phoenix/commit/0edb178f1285bba4ec555ced743a5ad4310d531c))
* **notification-service:** add NotificationService with 4 severity levels ([#886](https://github.com/HSF/phoenix/issues/886)) ([067155a](https://github.com/HSF/phoenix/commit/067155af4c8a7739f3d47e68273a379e194268d1))
* offload JiveXML/JSON parsing to Web Worker to prevent UI freeze ([f101fb3](https://github.com/HSF/phoenix/commit/f101fb3e31f678b10c504240feaa1d68786b936a))
* **state-manager:** serialize cut state to JSON and restore via Load State ([092814b](https://github.com/HSF/phoenix/commit/092814b35c88d532007c423680dca9df68c7904f)), closes [#872](https://github.com/HSF/phoenix/issues/872) [#863](https://github.com/HSF/phoenix/issues/863)
* support per-track linewidth in TracksMesh ([4c7d711](https://github.com/HSF/phoenix/commit/4c7d7118898426509d5fbf7ead7a4bfd1bc1d1f6))


### Performance Improvements

* **phoenix-ng:** isolate animation loop outside NgZone ([b8e1f98](https://github.com/HSF/phoenix/commit/b8e1f9875e6faaf4748a0b34beba926cebf460af)), closes [HSF/phoenix#827](https://github.com/HSF/phoenix/issues/827)


### Reverts

* Revert "chore: apply prettier and eslint fixes" ([8904c1c](https://github.com/HSF/phoenix/commit/8904c1cfcd829df43e2c3b6ab9494ce9f153d016))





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
* clear selections before track extension to prevent stale outlines ([594e3e8](https://github.com/HSF/phoenix/commit/594e3e845c6c6893b8bfb0542aa5f399275aa55d))
* correct stretch rendering logic, remove crop offsets, proper viewOffset and aspect handling ([1b836b3](https://github.com/HSF/phoenix/commit/1b836b3d28c2687cb4668cb8754207bd12a6a9e1))
* correct Stretch screenshot aspect ratio & restore camera aspect ([5a1662c](https://github.com/HSF/phoenix/commit/5a1662c2d59e993bb93a45a6e609d7738c8253dd))
* correct viewOffset typing to resolve TS2349 error ([07e9fc1](https://github.com/HSF/phoenix/commit/07e9fc1c06d5d76e010e004b43164a8458e20ba2))
* deduplicate three.js instance bundled by jsroot ([8e13cbc](https://github.com/HSF/phoenix/commit/8e13cbcf774bf3f6479f852fcce2b3217bc1991a)), closes [#655](https://github.com/HSF/phoenix/issues/655)
* dispose intermediate geometries after merging ([ad79b44](https://github.com/HSF/phoenix/commit/ad79b4421bd1a798796022178fef88769e5dab45))
* dispose WebGL renderers and revoke blob URLs to prevent resource leaks ([a59b067](https://github.com/HSF/phoenix/commit/a59b06747cdccabad6f8872c303eb5e41a3c3ae7)), closes [#845](https://github.com/HSF/phoenix/issues/845)
* dispose WebGL resources and event listeners on cleanup ([b7cd200](https://github.com/HSF/phoenix/commit/b7cd20090bf865887e58d6ee1a71109be3ea4dfe))
* **effects-manager:** sync selection outlines with object transforms ([cf02404](https://github.com/HSF/phoenix/commit/cf02404061e856b75cfc691ca2e6fdc753c18679))
* **event-display:** a patch to a typo ([90db004](https://github.com/HSF/phoenix/commit/90db0045a8bbd44d3b98b5b6ba5c636aa1ff62a3))
* exclude generated docs from ESLint to fix release build ([ca4c63b](https://github.com/HSF/phoenix/commit/ca4c63b7822640ec76e82067394d7dd25a60550c))
* **gltf:** dispose intermediate geometries after merge ([c50d18b](https://github.com/HSF/phoenix/commit/c50d18bede95c61e8a60e8e6e2a18416c2032f45))
* hide eta-phi panel button on LHCb section ([4f0c25c](https://github.com/HSF/phoenix/commit/4f0c25cc6e0bd5cdd7473448bb9aaad7ac276149))
* hide labels during animations until event objects fully appear ([efd4e3e](https://github.com/HSF/phoenix/commit/efd4e3e8756fcf63a76dca9036c2b7f92adfbd06))
* ignore generated docs in eslint ([c0dc65f](https://github.com/HSF/phoenix/commit/c0dc65f2fe39ca7e403f8a0494c1374536018957))
* **import-manager:** dispose intermediate geometries after GLTF merge ([2d4fb93](https://github.com/HSF/phoenix/commit/2d4fb93a34d55c7f4c6951c66a8d35d183b9f0d8))
* initialize callback functions + update Docker install step to fix CI ([4a6d799](https://github.com/HSF/phoenix/commit/4a6d7998ce4cb4d947e2f127cd4bb737fd6b8672))
* initialize callbacks + update Dockerfile base image to fix CI ([e86b35d](https://github.com/HSF/phoenix/commit/e86b35dc4bb9d279d160f2739605fe2c9e9bf9b5))
* **io-options-dialog:** add try/catch for JSON parse errors with user feedback ([#842](https://github.com/HSF/phoenix/issues/842)) ([d77601f](https://github.com/HSF/phoenix/commit/d77601fdab3c90430d949cf83d74c9d772b8a960))
* **jivexml:** prevent crash on missing XML tags in vertex parsing ([2752bb8](https://github.com/HSF/phoenix/commit/2752bb849da4dde90b90926bb4a7097d998a71f7))
* **make-picture:** remove outdated size check for tiled screenshots ([6d7a5f0](https://github.com/HSF/phoenix/commit/6d7a5f04eaad59866761437d27e0f6f873fbc438))
* **phoenix-objects:** guard against undefined track.pos ([35d496f](https://github.com/HSF/phoenix/commit/35d496f4f2f3bda4f145b087267836728ef99ab1))
* preserve main renderer during cleanup to prevent disposed-renderer reuse ([4cdb72a](https://github.com/HSF/phoenix/commit/4cdb72ac79f9874257f9267870b7d2f3ba9d83c4))
* python install and node-gyp python3 path for CI ([82e5612](https://github.com/HSF/phoenix/commit/82e5612df0e17d0931e69f06e5b8abfdf68be09b))
* re-apply collection cuts after event switch and clear registry on rebuild ([4683c91](https://github.com/HSF/phoenix/commit/4683c91b3dfe168df04dd23443d6cf79b5823bad))
* **release:** add OIDC permissions, pin action versions, fix exports warnings ([44dd281](https://github.com/HSF/phoenix/commit/44dd281ca9e421266843a8604c8604b4f0a116aa)), closes [#851](https://github.com/HSF/phoenix/issues/851)
* **release:** use actual release version for Docker tags ([4e4c7b8](https://github.com/HSF/phoenix/commit/4e4c7b835b9aced7e641f69d2760a5afe23ae41b))
* remove checkSize and disabled logic as requested ([c9ee693](https://github.com/HSF/phoenix/commit/c9ee693eeefb9521b3dda192929514d360e934ba))
* remove unsupported --verbose flag from yarn install ([56317f2](https://github.com/HSF/phoenix/commit/56317f2688134997aa97407f7ca9607abe6cd260))
* rename RendererManager.removeControls() to removeRenderer() ([#809](https://github.com/HSF/phoenix/issues/809)) ([66a7762](https://github.com/HSF/phoenix/commit/66a7762ff9c7438eef99db115b28611c6f23538d))
* **renderer-manager:** swap renderers in class state instead of local params ([9409909](https://github.com/HSF/phoenix/commit/94099093c180253e2a4a9f096328d2c01af32b9f)), closes [#808](https://github.com/HSF/phoenix/issues/808)
* replace cypress-plugin-snapshots with @frsource/cypress-plugin-visual-regression-diff ([10b296a](https://github.com/HSF/phoenix/commit/10b296a03c710129d6d8dd293fb32a963dfba455)), closes [#733](https://github.com/HSF/phoenix/issues/733)
* replace deprecated substr() with substring() in url-options-manager\n\nReplace window.location.href.substr() with substring() and add a guard\nfor missing query string to prevent incorrect behavior when the URL\nhas no '?' character." ([ddbd110](https://github.com/HSF/phoenix/commit/ddbd110cc72805b424655a47e3088877819af7f6))
* replace hardcoded column exclusion list with configurable Input ([c693972](https://github.com/HSF/phoenix/commit/c6939727c9a80891f5d58fe1e31933bcf214d7fd))
* reset callbacks and state on view transitions ([0c12096](https://github.com/HSF/phoenix/commit/0c12096a59a88a20567cb12890f8a51cd7e1dae9))
* resolve Dockerfile conflict and enable native build for lmdb ([247b909](https://github.com/HSF/phoenix/commit/247b909ac1e4474361f83fb554c2178ce2289da5))
* resolve duplicate AttributePipe and stabilize Angular 20 tests ([3646a9f](https://github.com/HSF/phoenix/commit/3646a9f4c69d098f01d8e9a79398088e1c90c539))
* restore callback typings + initialize defaults + replace python with python3 in Dockerfile ([0c41d48](https://github.com/HSF/phoenix/commit/0c41d485411ed0f297ade85e69a180948fa1e6a2))
* restore crop/stretch logic + integrate tiling safely ([cc8b764](https://github.com/HSF/phoenix/commit/cc8b76445bcc95a7c5b274a7646d437178683e07))
* restore default UI config for LHCb ([f4b4b4e](https://github.com/HSF/phoenix/commit/f4b4b4e13cc06a3d4002d40b738515e6bdbc2229))
* restore stretch aspect logic + safe TS guards ([5eddf2d](https://github.com/HSF/phoenix/commit/5eddf2d90695d022ad22ccc241bb6036c07f1ce1))
* revert rainbow selection to amber glow, improve jet and selection UX ([#839](https://github.com/HSF/phoenix/issues/839)) ([0f6da97](https://github.com/HSF/phoenix/commit/0f6da97424adb839019ff0bfcfb56ee85c2da018))
* safe camera view offset calls ([e06a9c2](https://github.com/HSF/phoenix/commit/e06a9c2facc952facf9398e87c78366dbb0366c1))
* **scene-manager:** dispose GPU resources on event switch ([ae6df4a](https://github.com/HSF/phoenix/commit/ae6df4a1a28eef1fe179f8604cb894395f0e5df7))
* **selection-manager:** prevent duplicate event listeners on re-init ([cb9daec](https://github.com/HSF/phoenix/commit/cb9daecbc62929a8c15cc32cf9e64ddef7fc09bd))
* stabilize Jest tests for Angular 20 compatibility ([3270baf](https://github.com/HSF/phoenix/commit/3270baf572dddc958aab2e56ef19d2e0376d7a32))
* **test:** make setup-jest ESLint-safe for Angular 20 ([504a131](https://github.com/HSF/phoenix/commit/504a13186f22787d1545b859a6ee9cf1d7dbf4c0))
* **three-manager:** clear selections on event switch to prevent memory leak ([1335d57](https://github.com/HSF/phoenix/commit/1335d579228b47897c0624df99bd88df599de920))
* **three-manager:** complete event listener cleanup on re-init ([a72f27b](https://github.com/HSF/phoenix/commit/a72f27bb748320148b8e9973728e9e54cba5594f))
* **ui:** clear cycle-events interval on component destroy ([8b650d5](https://github.com/HSF/phoenix/commit/8b650d5fb26a37b62b43b715f5e65921e7b66127))
* **ui:** handle FileReader errors in IO options dialog ([005e6d1](https://github.com/HSF/phoenix/commit/005e6d1c44e43a704000ca80e421e306746ce38d))
* upgrade tween.js to v25 with explicit group management ([acec46c](https://github.com/HSF/phoenix/commit/acec46ce0829545db1251f8238f4d4dc4a265622)), closes [#680](https://github.com/HSF/phoenix/issues/680)
* upgrade TypeScript to 5.7 with Jest ESM mocks ([7969ece](https://github.com/HSF/phoenix/commit/7969ece4ff3a169bb27f6cac0cb51b1188b54dfe))
* use Angular build configs for deploy scripts to avoid outputPath override ([5d5a986](https://github.com/HSF/phoenix/commit/5d5a986fbfb98d1fba4879415fa0aa32dc3c6cff))
* use distinct icon for collections info panel ([7cbb895](https://github.com/HSF/phoenix/commit/7cbb89510696e50f9bc3c4f4d73c76fa701b63e4))
* use InstancedMesh for CaloCells to prevent WebGL crash ([#474](https://github.com/HSF/phoenix/issues/474)) Signed-off-by: rx18-eng <remopanda78@gmail.com> ([766d3ba](https://github.com/HSF/phoenix/commit/766d3ba8fbd7924cc0be0c70c7495d5a52d5e85e))


### Features

* add eta-phi energy map panel ([012fb8d](https://github.com/HSF/phoenix/commit/012fb8d7a218aacc2d499d3ca4da06c7fd9e79ae))
* add event dataset browser with physics-aware filtering ([#861](https://github.com/HSF/phoenix/issues/861)) ([28a8995](https://github.com/HSF/phoenix/commit/28a8995a653579846efd50342952ff7e414d4a48))
* add per-collection track extension to radius ([#177](https://github.com/HSF/phoenix/issues/177)) ([2983295](https://github.com/HSF/phoenix/commit/2983295225d25b7e3e1af448cd584f09f2dee21b))
* add PHYSLITE ROOT file loader for ATLAS Open Data ([#823](https://github.com/HSF/phoenix/issues/823)) ([d9ff993](https://github.com/HSF/phoenix/commit/d9ff993fb74309cb28d87f8dd47b8d7d23615ce4))
* add tiled screenshot rendering to support very large images ([#581](https://github.com/HSF/phoenix/issues/581)) ([67d522d](https://github.com/HSF/phoenix/commit/67d522dbc1900d01787d9b9afbf62f85d9d51ce4))
* add typed event data pipeline with loader registry ([901707a](https://github.com/HSF/phoenix/commit/901707ac8c233f1f0a8159b927627c8ae5d0079d))
* add URL deep linking with full view state sharing ([4124325](https://github.com/HSF/phoenix/commit/4124325e3fbdff737a5394802d1b0ca6469f75f9))
* add URL event loading with auto-refresh clean-branch([#448](https://github.com/HSF/phoenix/issues/448)) ([1b95c31](https://github.com/HSF/phoenix/commit/1b95c3166a375ba05fdad9ec9144bc538b9711fe))
* **effects-manager:** add EffectsState enum and setHoverColor() ([#886](https://github.com/HSF/phoenix/issues/886)) ([eabcdbf](https://github.com/HSF/phoenix/commit/eabcdbfd0d27ed3c3d17649c5d5880191ccfe67e))
* **event-display:** implement performant rainbow selection system with multi-object support ([bfa2705](https://github.com/HSF/phoenix/commit/bfa2705610ab081e68a1f3a8b5ba3bdb1a32620f))
* **event-display:** implement rainbow outline selection system with EdgesGeometry ([6bb0256](https://github.com/HSF/phoenix/commit/6bb0256f772fbcc2d57add191e6f422cb06f283c))
* **event-display:** migrate to controls-based architecture with dual canvas support ([b045001](https://github.com/HSF/phoenix/commit/b045001c71dd7c640ae772e94c2ab5daf79abcb5))
* make UI components configurable via UIMenuConfig ([#61](https://github.com/HSF/phoenix/issues/61)) ([09efeb8](https://github.com/HSF/phoenix/commit/09efeb8d6c4461eaeafc06176f5f070f6ce0355b))
* merge screenshot mode into make picture menu ([#540](https://github.com/HSF/phoenix/issues/540)) ([0edb178](https://github.com/HSF/phoenix/commit/0edb178f1285bba4ec555ced743a5ad4310d531c))
* offload JiveXML/JSON parsing to Web Worker to prevent UI freeze ([f101fb3](https://github.com/HSF/phoenix/commit/f101fb3e31f678b10c504240feaa1d68786b936a))
* **state-manager:** serialize cut state to JSON and restore via Load State ([092814b](https://github.com/HSF/phoenix/commit/092814b35c88d532007c423680dca9df68c7904f)), closes [#872](https://github.com/HSF/phoenix/issues/872) [#863](https://github.com/HSF/phoenix/issues/863)
* support per-track linewidth in TracksMesh ([4c7d711](https://github.com/HSF/phoenix/commit/4c7d7118898426509d5fbf7ead7a4bfd1bc1d1f6))


### Reverts

* Revert "chore: apply prettier and eslint fixes" ([8904c1c](https://github.com/HSF/phoenix/commit/8904c1cfcd829df43e2c3b6ab9494ce9f153d016))





## [3.0.5](https://github.com/HSF/phoenix/compare/v3.0.4...v3.0.5) (2024-11-30)

**Note:** Version bump only for package root

## Unreleased

- Add per-collection "Extend to radius" option for tracks (#177)
	- New helper: `RKHelper.extrapolateFromLastPosition(track, radius)`
	- UI: dat.GUI and Phoenix menu controls to toggle extension and set radius
	- Scene update: `SceneManager.extendCollectionTracks(collectionName, radius, enable)`





## 3.0.4 (2024-11-29)

**Note:** Version bump only for package root





## [3.0.3](https://github.com/HSF/phoenix/compare/v3.0.2...v3.0.3) (2024-11-22)

**Note:** Version bump only for package root





## [3.0.2](https://github.com/HSF/phoenix/compare/v3.0.1...v3.0.2) (2024-11-22)

**Note:** Version bump only for package root





## [3.0.1](https://github.com/HSF/phoenix/compare/v2.17.0...v3.0.1) (2024-11-22)

**Note:** Version bump only for package root





# 3.0.0 (2024-11-21)

**Note:** Version bump only for package root





# 2.17.0 (2024-11-21)

**Note:** Version bump only for package root





# 2.16.0 (2024-03-24)

**Note:** Version bump only for package root





## [2.15.2](https://github.com/HSF/phoenix/compare/v2.15.1...v2.15.2) (2024-03-22)

**Note:** Version bump only for package root





## 2.15.1 (2024-03-22)

**Note:** Version bump only for package root





# [2.15.0](https://github.com/HSF/phoenix/compare/v2.14.1...v2.15.0) (2024-03-21)


### Features

* run linters against staged git files ([83f1684](https://github.com/HSF/phoenix/commit/83f16849fb15322148d717c9310456298bc586b3))


### Reverts

* Revert "chore(release): v2.15.0" ([8f018e7](https://github.com/HSF/phoenix/commit/8f018e7c11284d3dfd4290f84e87949b8ac2e9d7))
* Revert "Set the initial value of sparsity to 2" ([0bc057e](https://github.com/HSF/phoenix/commit/0bc057ea0f356401ed23640c3b82ef53ca6be5ec))





## 2.14.1 (2023-05-14)


### Bug Fixes

* configure git when trying to release ([fc4ae96](https://github.com/HSF/phoenix/commit/fc4ae96efdb5ce47db09c0e026fce4561a42ec24))





# [2.14.0](https://github.com/HSF/phoenix/compare/v2.13.0...v2.14.0) (2023-03-22)

**Note:** Version bump only for package root





# [2.13.0](https://github.com/HSF/phoenix/compare/v2.12.0...v2.13.0) (2023-03-02)


### Reverts

* Revert "Updated versions to try to reduce yarn warnings" ([477845f](https://github.com/HSF/phoenix/commit/477845f916b9da939a8fbe8c3eb7278684255813))





# [2.12.0](https://github.com/HSF/phoenix/compare/v2.11.4...v2.12.0) (2023-01-13)

### Bug Fixes

- **event-display:** allowing geometry name to be undefined ([9ffb5e2](https://github.com/HSF/phoenix/commit/9ffb5e2cfab7066c69e2f8fa9f058f15a5160b7c))
- **event-display:** make side and length optional in calo cell params ([448eb4f](https://github.com/HSF/phoenix/commit/448eb4fafc722f2c6c1febad69c7a5ce047a963e))

### Features

- **event-display:** adding side and length variables for the calo cell/cluster ([29beae7](https://github.com/HSF/phoenix/commit/29beae782b0c86aaf55fb266f924ea49d23f7365))

## [2.11.4](https://github.com/HSF/phoenix/compare/v2.11.3...v2.11.4) (2022-10-27)

### Bug Fixes

- **event-display:** An argument for 'camera' was not provided ([dcb4c88](https://github.com/HSF/phoenix/commit/dcb4c8844342cd997d7bd7ba7f9d1d316eb0b602))
- linting ([f97e615](https://github.com/HSF/phoenix/commit/f97e6151a14dd9c9bee6af5c11222cc83b573d57))
- linting ([219913d](https://github.com/HSF/phoenix/commit/219913d7687e543c6a46e4e2b0894729e7a31931))

### Reverts

- Revert "test(app): remove Jasmine-Karma setup and add Jest config" ([dfb4177](https://github.com/HSF/phoenix/commit/dfb4177c818403fac41835ee440721dea15d93be))
- Revert "test(app): tests inside phoenix-ng wont run so add a jest config closer to it" ([206f230](https://github.com/HSF/phoenix/commit/206f230c96d8be7abd5f87acdeff45bbaedad7d8))
- Revert "test(app): tests inside phoenix-app should use Jest APIs instead of Jasmine" ([14de840](https://github.com/HSF/phoenix/commit/14de840ba4b8a527b6dc73adb9e149544c034404))
- Revert "test(app): tests inside phoenix-ui-components should use Jest APIs instead of Jasmine" ([062f714](https://github.com/HSF/phoenix/commit/062f714fa57bf8bad602df77f37aa3c6f718e306))
- Revert "test(app): fix linting and minor changes" ([2fd47c6](https://github.com/HSF/phoenix/commit/2fd47c6533103d1a2e9b06e642654b236ade1863))

## [2.11.3](https://github.com/HSF/phoenix/compare/v2.11.2...v2.11.3) (2022-10-03)

### Bug Fixes

- **app:** Update entry point of ui library after angular migration. ([ff3b85f](https://github.com/HSF/phoenix/commit/ff3b85f4932d6f9bc1333f61a915328f1f5ab144))

## [2.11.2](https://github.com/HSF/phoenix/compare/v2.11.0...v2.11.2) (2022-10-03)

### Reverts

- Revert "Simple angular 14 fix" ([f40beac](https://github.com/HSF/phoenix/commit/f40beac4947bdff5bb2e7543756f057c31761f30))
- Revert "Revert to using symlinking for development flow" ([4695101](https://github.com/HSF/phoenix/commit/4695101d84fdaa38583ee3eab29b246b0bd0bafe))
- Revert "Improve scripts after removing phoenix-event-display from phoenix-ng 'paths'" ([24ecd77](https://github.com/HSF/phoenix/commit/24ecd773dd0a362f02b3bb924b637ae9cee8e7f8))

## [2.11.1](https://github.com/HSF/phoenix/compare/v2.11.0...v2.11.1) (2022-09-29)

**Note:** Version bump only for package root

# [2.11.0](https://github.com/HSF/phoenix/compare/v2.10.0...v2.11.0) (2022-09-13)

### Bug Fixes

- **app:** generic error handling ([09b048f](https://github.com/HSF/phoenix/commit/09b048f43ff7ea89b76849df3e7c99279d53210d))
- **event-display:** add another jsroot script that's loaded as a dependency ([9efb99d](https://github.com/HSF/phoenix/commit/9efb99d3c385f50fa9517acbff3601c2d1429697))
- **event-display:** fix loading of CMS geometry ([780be92](https://github.com/HSF/phoenix/commit/780be92df74fbb251e26ce4fb77c20cb287a6e12))

### Features

- **app:** add global error handling ([e1b368f](https://github.com/HSF/phoenix/commit/e1b368f734ca7f731fd1dd775697fb68d43dd9da))
- **event-display:** add root geometry loading to loading manager ([6c92e33](https://github.com/HSF/phoenix/commit/6c92e33c0a0e7f516462ab05d7c0e07e89d4ee82))
- **event-display:** load root geometry in io options correctly ([ff77aaa](https://github.com/HSF/phoenix/commit/ff77aaa0c938e83f9075072bd2f5d5a66def5e7d))
- **event-display:** remove loadJSRootScripts function from script loader ([e152933](https://github.com/HSF/phoenix/commit/e1529336edc0e1a5f6718129a0881618e5c00ecc))
- **event-display:** update jsroot usage in JSRootEventLoader ([4791f53](https://github.com/HSF/phoenix/commit/4791f5360050944c82a1cf6ebbf921d6b969008a))
- **event-display:** use jsroot 7 to load root json geometry ([5518a3e](https://github.com/HSF/phoenix/commit/5518a3ececb50fdb5a346c9b2999a43249d16dac))
- **event-display:** use url inside of objects for loading jsroot geometries ([a54d302](https://github.com/HSF/phoenix/commit/a54d302e321cd064e62dc5e05136727e6a8dfd9b))

# [2.10.0](https://github.com/HSF/phoenix/compare/v2.9.0...v2.10.0) (2022-07-21)

### Features

- **app:** allow customization of options in experiment info component ([f56fa96](https://github.com/HSF/phoenix/commit/f56fa96d3eddee2aeea9def7b29a0bc82aa9c75d))
- **app:** reorganize range slider ([57d4ed1](https://github.com/HSF/phoenix/commit/57d4ed1115a258f1eaea14200e5557578b7e121f))

# [2.9.0](https://github.com/HSF/phoenix/compare/v2.8.0...v2.9.0) (2022-06-17)

### Bug Fixes

- **event-display:** fix clipping angle not being applied from menu config ([62bf178](https://github.com/HSF/phoenix/commit/62bf178263d0aa278c2570ad6a209da28c207c5b))
- **event-display:** fix geometry not being loaded correctly in menu ([7e0870b](https://github.com/HSF/phoenix/commit/7e0870b3577f8e2e2a72797755e58d838be67eb7))
- **event-display:** fix opacity not being set for LHCb geometry ([65e657b](https://github.com/HSF/phoenix/commit/65e657be19836a2aac6eb5c879529fd84f0bb2b7))

### Features

- **app:** add component to periodically cycle through events ([05ae1d6](https://github.com/HSF/phoenix/commit/05ae1d6db8892d4504d3f5532cb165b31663bcc8))

# [2.8.0](https://github.com/HSF/phoenix/compare/v2.7.0...v2.8.0) (2022-05-16)

**Note:** Version bump only for package root

# [2.7.0](https://github.com/HSF/phoenix/compare/v2.6.0...v2.7.0) (2022-04-05)

### Features

- **app:** add object clipping for upper and lower geometry ([1788560](https://github.com/HSF/phoenix/commit/1788560fb3f6a3e2e0862cd7ca12c31779a0c3da))
- **app:** add start clipping angle ([21877b6](https://github.com/HSF/phoenix/commit/21877b6276e2be488e305fb079becabb1936c5bf))
- **app:** add start clipping angle and opening angle for object clipping ([9bc48e0](https://github.com/HSF/phoenix/commit/9bc48e0d00e0710cfc58fe3ce3a2f16dd8efc1ca))
- **app:** add start clipping angle and opening angle for object clipping ([12b1754](https://github.com/HSF/phoenix/commit/12b1754161db803abdf74afcd4d75732f8905503))
- **app:** add start clipping angle and opening angle for object clipping ([4c5fac9](https://github.com/HSF/phoenix/commit/4c5fac913baac2acad09e930274135eea5786a0b))
- **app:** add start clipping angle and opening angle for object clipping ([a8336ae](https://github.com/HSF/phoenix/commit/a8336ae568613aa5cc1afc07bf0be5c157940ac2))
- **app:** add start clipping angle and opening angle for object clipping ([7673435](https://github.com/HSF/phoenix/commit/7673435057de21095faa658f618fd1f911238ada))
- **app:** add start clipping angle and opening angle for object clipping ([3255a65](https://github.com/HSF/phoenix/commit/3255a65a8aa04d6f1a58b7724a10032cdd071e7e))
- **event-display:** add docs to phoenix ui implementations ([0c48b27](https://github.com/HSF/phoenix/commit/0c48b27ddf78700d939fe34f15ad065e3acb811f))
- **event-display:** add function to get event data type folder of each menu ([c91aa0e](https://github.com/HSF/phoenix/commit/c91aa0e41532281443200e22f92f0754f4bb3296))
- **event-display:** add interface for Phoenix UI ([aaed8f5](https://github.com/HSF/phoenix/commit/aaed8f50fee8fb2ce1661fd68ed1b25cde9df9e3))
- **event-display:** implement phoenix-ui interface for phoenix menu ([d4866ea](https://github.com/HSF/phoenix/commit/d4866ea58a1bac188682d401a56ec1eaf6af72a0))
- **event-display:** implement PhoenixUI interface for dat.GUI menu ([a4e8aaa](https://github.com/HSF/phoenix/commit/a4e8aaaa804973e3175bdca1d4e86ae833d21df8))
- **event-display:** update calls to ui-manager ([473a39c](https://github.com/HSF/phoenix/commit/473a39c489a8aa512bac810912ee6fa4b7bfd34b))
- **event-display:** update phoenix loader UI manager for PhoenixUI interface ([f2376cc](https://github.com/HSF/phoenix/commit/f2376cc8bbb9247e6598c82acab57501c5a04f80))
- **event-display:** use generic menus in ui-manager ([7a42b65](https://github.com/HSF/phoenix/commit/7a42b659f6be3c57e22d9be834fb19caa00661c1))

# [2.6.0](https://github.com/HSF/phoenix/compare/v2.5.2...v2.6.0) (2022-02-28)

### Bug Fixes

- **app:** export file explorer component to fix build ([fb400da](https://github.com/HSF/phoenix/commit/fb400dab16f5de1d5538fd40da79ecda0262ec6b))
- **app:** fix browser error after packages update ([4cc9215](https://github.com/HSF/phoenix/commit/4cc9215b44e07d881d60e2c62a04a9349cabaa28))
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
- **app:** do not load local config if set in URL ([94c7e04](https://github.com/HSF/phoenix/commit/94c7e04ba840795cf0c23ed25295a96d99b2ddcf))
- **app:** fix error in qrcode component ([7c9cd19](https://github.com/HSF/phoenix/commit/7c9cd19db61d4f2cd6aee214d8519dc6bb8179dd))
- **app:** make checkbox labels consistent ([84735f9](https://github.com/HSF/phoenix/commit/84735f9fa65c7d1fb29a13b4c235901c505fa6a6))
- **app:** removed the redundant "checkbox-wrapper" class and replaced "hide" class with d-none bootstrap class ([36f077c](https://github.com/HSF/phoenix/commit/36f077c375f304668401fbf4cab201e31804e01c))
- **app:** worked on the requested pr changes ([d7bbc08](https://github.com/HSF/phoenix/commit/d7bbc086a62087c45eb1f185232dafad25bfae73))
- **app:** worked upon final comments on pr ([17d81d3](https://github.com/HSF/phoenix/commit/17d81d3aed9dcfff29e3dae82ce2d3cd94d11cbb))
- **event-display:** fix jets disappearing on scaling to 0 ([14cdc8f](https://github.com/HSF/phoenix/commit/14cdc8f49bac8482d607614d59e6391879a90e90))
- **event-display:** lint fix ([9b6fe8f](https://github.com/HSF/phoenix/commit/9b6fe8f316ffbb88ed1caa66647f2e92887f28a6))
- **event-display:** moved inline styles onto scss ([2ca8174](https://github.com/HSF/phoenix/commit/2ca817491243482c9a45608fd9938b9b0d2355cd))
- update read files script to return file URL ([e8036e0](https://github.com/HSF/phoenix/commit/e8036e08e06d3680a14869b4f689558be0beaf1a))

### Features

- **app:** fix imports after sass update ([2550f7d](https://github.com/HSF/phoenix/commit/2550f7d2c3a81bee1a9ca157a70068ea1cb843da))
- update packages ([26444f1](https://github.com/HSF/phoenix/commit/26444f15aba104f86357670f0e54e255dcf85123))
- **app:** added a checkbox to hide invisible objects in collections ([aa75963](https://github.com/HSF/phoenix/commit/aa759630ca16d875fed9b2224df13839ab11fa2c))
- **app:** manually generate qrcode ([474bcc7](https://github.com/HSF/phoenix/commit/474bcc7fe4cede8fe2a02830a40dc2a0d4c3333a))
- **app:** QR code generation with ng-qrcode ([f35d146](https://github.com/HSF/phoenix/commit/f35d146ae766d9435985365df57e2bb9f5b343de))
- **event-display:** added sorting feature in collections table ([8666b3a](https://github.com/HSF/phoenix/commit/8666b3ab4e9735a2c3d301b3cc06e8819081033e))
- **event-display:** externalize three.js dependency in webpack bundle ([6a7e82f](https://github.com/HSF/phoenix/commit/6a7e82f0fb174e126b854818237eff7c1753abde))
- **event-display:** improve JiveXML loader ([34a783c](https://github.com/HSF/phoenix/commit/34a783c0bfbc68f57abbb68e50fb9dc9e0cf1d40)), closes [#364](https://github.com/HSF/phoenix/issues/364)
- **event-display:** simplify phoenix menu node types ([c60b3c1](https://github.com/HSF/phoenix/commit/c60b3c18f79d0274c05dbf68f1b92c9a79d4b209))

# [2.4.0](https://github.com/HSF/phoenix/compare/v2.3.2...v2.4.0) (2021-10-28)

### Bug Fixes

- **app:** proper code format with yarn lint in Info Panel ([dbb0f16](https://github.com/HSF/phoenix/commit/dbb0f168de91f5d8d9302101e4f462cd6b802818))
- **app:** take version for phoenix-event-display ([17e5c11](https://github.com/HSF/phoenix/commit/17e5c11b84df554d3293741014d4a7d9c6de2499))
- **event-display:** handle AR and VR permission errors ([dfbc6a2](https://github.com/HSF/phoenix/commit/dfbc6a2e97236408bcaa808221ca837576a1b6c5))
- **event-display:** update three.js imports ([4e41f72](https://github.com/HSF/phoenix/commit/4e41f72491486e68166251d98c45417dc63d1a8b))
- **event-display:** use proper error handling for local storage ([55cad7c](https://github.com/HSF/phoenix/commit/55cad7c9721d2949dd17ec4055946dbcd669179e))
- update PHP script's error response ([824b3e1](https://github.com/HSF/phoenix/commit/824b3e13ef92a18633ef6c569600cff43e967e8e))

### Features

- update all packages ([c0af497](https://github.com/HSF/phoenix/commit/c0af4975040881e6151cc2af36a2ea89da1938d8))
- **app:** Display Phoenix Version in Info Panel ([5cc08b4](https://github.com/HSF/phoenix/commit/5cc08b4e52cded24074df1681fc2369a93c529d0))
- **event-display:** remove labels on event load ([75f829a](https://github.com/HSF/phoenix/commit/75f829a6d8aa630b1573ec9dc739cbe7e82c9fdc))

## [2.3.2](https://github.com/HSF/phoenix/compare/v2.3.1...v2.3.2) (2021-09-28)

### Bug Fixes

- **event-display:** remove XRSessionInit type from xr-manager ([608f529](https://github.com/HSF/phoenix/commit/608f5295d1ec8de5fb8d7da3be511748e642d040))

## [2.3.1](https://github.com/HSF/phoenix/compare/v2.3.0...v2.3.1) (2021-09-28)

### Bug Fixes

- **event-display:** add @types/three package as a dev dependency ([10244f7](https://github.com/HSF/phoenix/commit/10244f7da66782027636df00fbfd5383befb1668))

### Features

- **event-display:** function to get url options from url options manager ([0ba5097](https://github.com/HSF/phoenix/commit/0ba509786be4cc23fb702a8fe940b09e2f278de6))
- Add API files for reading event data and config from server ([ccc8c5a](https://github.com/HSF/phoenix/commit/ccc8c5a4e8d24268877117078503a1ab6e5f3268))

# [2.3.0](https://github.com/HSF/phoenix/compare/v2.2.0...v2.3.0) (2021-09-20)

### Bug Fixes

- **app:** fix homepage button active style ([bc7d375](https://github.com/HSF/phoenix/commit/bc7d3759e000f8baeb5ca527e06b7bc04593eb69))
- **event-display:** do not apply Phoenix menu node toggle if undefined in config ([bf98a24](https://github.com/HSF/phoenix/commit/bf98a246d9808834b902b9b447d5e7f597eba6d2))
- **event-display:** fix cuts not displaying for tracks in collections info ([14d5f3a](https://github.com/HSF/phoenix/commit/14d5f3a62384dccb63e69aea9de568227db0545c))
- **event-display:** fix error in adding labels for electrons ([98c7055](https://github.com/HSF/phoenix/commit/98c70552ffb996957070cb2fa8119fc75d0864d3))
- **event-display:** fix opacity for tracks ([094261c](https://github.com/HSF/phoenix/commit/094261c61ef9f7715c09530e907aa6913290a648))

### Features

- Upgrade all packages ([4698ea4](https://github.com/HSF/phoenix/commit/4698ea4ed623c579e0720fd9d2a0dbdb16985181))
- Upgrade typescript to 4.3.5 ([6fbc344](https://github.com/HSF/phoenix/commit/6fbc3443750c2473f26d70d58398cd84503d00b6))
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
- **event-display:** fix AR not working in playground ([7f35fdb](https://github.com/HSF/phoenix/commit/7f35fdbf2a1907cd8f23114f2725360c9823c9a2))
- **event-display:** fix bug in jive xml loader ([39241a4](https://github.com/HSF/phoenix/commit/39241a4a1e074e3e3c3e5b5b5a04e0dd61f8fc4c))
- **event-display:** fix collection color not working with load state ([4603dbc](https://github.com/HSF/phoenix/commit/4603dbcf18606da62e1a1649b5b1ea9b0505ea2d))
- **event-display:** fix load state throwing error ([16ea0df](https://github.com/HSF/phoenix/commit/16ea0df2805d2b8517fa395008b0de0f6be40c39))
- **event-display:** fix tests ([7e9c733](https://github.com/HSF/phoenix/commit/7e9c733a691ee6e66f5fd16cc120d46b4a44aa85))
- **event-display:** increase max cut value for jets ([9f4cf7c](https://github.com/HSF/phoenix/commit/9f4cf7cf0f59744293b6714c447152defeb4c6ea)), closes [#336](https://github.com/HSF/phoenix/issues/336)
- **event-display:** use coneR, if available, to determine jet width ([d4b62c2](https://github.com/HSF/phoenix/commit/d4b62c218b24f40da787648175cb790ad62bcc54))
- Fix linting issues and update code ([dc7d74a](https://github.com/HSF/phoenix/commit/dc7d74a9bedb86a27fdd8a5326108e20274eafbd))

### Features

- **event-display:** improve handling of scale option and add it for vertices ([34d9b2c](https://github.com/HSF/phoenix/commit/34d9b2c70f9e2b4cd2df16663c73aa8992a78dc4))
- update all packages including Angular ([9a88331](https://github.com/HSF/phoenix/commit/9a883317c910e928ef9164b9f5495972426b0494))
- update packages except Angular ([26eff0e](https://github.com/HSF/phoenix/commit/26eff0ee71bbaed9afa484bfddeaa695044fc447))
- **app:** option to start AR with or without DOM overlay ([9a6c243](https://github.com/HSF/phoenix/commit/9a6c24311621eaed644da582876345cee04415b0))
- **event-display:** JiveXML, load coneR (set default if missing). ([867d28a](https://github.com/HSF/phoenix/commit/867d28a0f98d6a6cf3a4f93289e845452d98bce6))
- **event-display:** make background transparent in AR mode ([46b8aee](https://github.com/HSF/phoenix/commit/46b8aee4b277dbbce01251c7182c6b8cb081bc50))
- **event-display:** use dom overlay for AR ([c897ab3](https://github.com/HSF/phoenix/commit/c897ab331d1b5481ac6c4951040f2eb303800e13))

# [2.1.0](https://github.com/HSF/phoenix/compare/v2.0.0...v2.1.0) (2021-06-28)

### Bug Fixes

- **app:** apply fixes after updating Angular using CLI ([b2316bf](https://github.com/HSF/phoenix/commit/b2316bfb4485cf3865fd8868f8ac3bde54b62ed9))
- **app:** clean packages not used in phoenix-ng ([037af62](https://github.com/HSF/phoenix/commit/037af62579394a72dc3ba7777055d6ada3d8908a))
- **app:** downgrade typescript to 4.2.4 ([cb3bc28](https://github.com/HSF/phoenix/commit/cb3bc28a80f2f47bbef0536ff42b35c2fab9e242))
- **app:** fix build of phoenix-ui-components ([8a3094d](https://github.com/HSF/phoenix/commit/8a3094d3cc16a95b397f7051e500c1e94af1677d))
- **app:** fix development serve build and update material ui styles ([dcf8010](https://github.com/HSF/phoenix/commit/dcf8010688179d2be0f6675a4683459958875776))
- **app:** fix node_modules path in angular config ([3525101](https://github.com/HSF/phoenix/commit/3525101149c6451093afb323cd29e0850f6e4f43))
- **app:** fix typescript version for angular ([01d8b49](https://github.com/HSF/phoenix/commit/01d8b499df4bead9d30ef2e0db3121ac22ad559f))
- **app:** improve styles of phoenix menu ([ac0a0c4](https://github.com/HSF/phoenix/commit/ac0a0c46902fcaea7c6d6fc94ad788a0b93a778c))
- **app:** make config visible with scrollable phoenix menu ([ab42d98](https://github.com/HSF/phoenix/commit/ab42d98e3d949d54665987588b078aab4b20d52a))
- **app:** remove the full LHCb run3 geometry ([7a0c895](https://github.com/HSF/phoenix/commit/7a0c895270fa44af6b5ba0ab9217f3c493baea72))
- **app:** update Angular packages and fix compilation bug ([51fd924](https://github.com/HSF/phoenix/commit/51fd924a7d3c5a0a643991ba3b501ab645dd6211))
- **event-display:** bug when handling out-of-bounds theta ([717304e](https://github.com/HSF/phoenix/commit/717304e724847de0e5f9f027b62ce953ddb543c9))
- **event-display:** cuts to match pT values ([62ae417](https://github.com/HSF/phoenix/commit/62ae417551e5715f81741942ace34fe89d60aa0c))
- **event-display:** fix pt scale of compound objects for JiveXML ([a821e42](https://github.com/HSF/phoenix/commit/a821e42064113e3203f2b0aa8845751105d7ba5f))
- **event-display:** handle track pT as p (scale correctly) ([7b839e3](https://github.com/HSF/phoenix/commit/7b839e333273ad4965de7a34e83b9ffc521f8f33))
- **event-display:** simplify handling of compound objs needing a track extrapolation ([3daabc5](https://github.com/HSF/phoenix/commit/3daabc5a95ea1384d0f212f52db67b507e92da20))
- **event-display:** since can scale jets, no longer limit length ([bb41683](https://github.com/HSF/phoenix/commit/bb41683910a2ee8a03f00fef71da86d14aae3f2c))

### Features

- **app:** Add the new LHCb run3 geometry into multiple parts ([40139b7](https://github.com/HSF/phoenix/commit/40139b743554b4670be9488c54139ba06e089fdd))
- **app:** add toggle for AR ([a703bdd](https://github.com/HSF/phoenix/commit/a703bddcbfa5860239a905dc2c160f289a8e633c))
- **app:** allow scrolling for phoenix menu ([3068d42](https://github.com/HSF/phoenix/commit/3068d4202093f5dcb3e909d909fb2b45aae54be1))
- **event-display:** add AR manager ([3017ca9](https://github.com/HSF/phoenix/commit/3017ca911e8c636154df8c4ceb441661fe39393f))
- **event-display:** add docs to AR manager ([5334996](https://github.com/HSF/phoenix/commit/53349963b949c2dc1ef25ae0ed2ccae648f4ffcd))
- **event-display:** add scene to window EventDisplay object ([07d8633](https://github.com/HSF/phoenix/commit/07d86335a55e30372693640bc32481c3506fd63a))
- **event-display:** combine repeating code for VR and AR into XR ([50fc5f7](https://github.com/HSF/phoenix/commit/50fc5f77367a898e5a48a2e2f3ec6c67e92749e5))
- **event-display:** create a common xr-manager ([2700aaf](https://github.com/HSF/phoenix/commit/2700aafc1b561d263ffe5bd55e02075957f69e47))
- **event-display:** extend ARManager from XRManager ([ae76d4a](https://github.com/HSF/phoenix/commit/ae76d4a0b9a56de07b6dfa75198cc2614ba081db))
- **event-display:** extend VRManager from XRManager ([15dd07c](https://github.com/HSF/phoenix/commit/15dd07c67972d5920f0234d9da1ac3e5173f96f9))
- **event-display:** handle camera position differently for AR ([5894cac](https://github.com/HSF/phoenix/commit/5894cac9bf973b3f3db04e5e2753ddd60108f44f))
- **event-display:** refactor to make general getCompound from getMuon ([dfe8e8d](https://github.com/HSF/phoenix/commit/dfe8e8dd495913c778e9135084c31fe5cb03b816))
- **event-display:** setup AR with event display ([8e7396f](https://github.com/HSF/phoenix/commit/8e7396fc80e62545989cef1f5b08dbe3731c853c))
- **event-display:** use new extrapolationLimit of RKHelper and better debug output ([14e4cbb](https://github.com/HSF/phoenix/commit/14e4cbbf1c7c5d0913a164885c15cebb64be0d04))
- **event-display:** use workaround to manage scale in AR ([a5481e1](https://github.com/HSF/phoenix/commit/a5481e1de384d38bbbd9b54445b871994619f08f))
- **event-display:** working AR setup in event display ([fdd492a](https://github.com/HSF/phoenix/commit/fdd492ad3efdb3a966c15b7f3fb5ae3d151ab1e0))

# [2.0.0](https://github.com/HSF/phoenix/compare/v1.7.0...v2.0.0) (2021-06-08)

### Bug Fixes

- **app:** add correct LHCb event data file ([4e0799a](https://github.com/HSF/phoenix/commit/4e0799af834b2b348afbaeb9abd42d434ed9f7a3))
- **app:** automatically load the new LHCb data file ([7b778ba](https://github.com/HSF/phoenix/commit/7b778ba4784bfecd045dba3933d350774e5e3f0a))
- **app:** fix fullscreen test ([be477a0](https://github.com/HSF/phoenix/commit/be477a0d0dc1f44a3e0ea68a92b5d0c642cd617a))
- **app:** remove redundant CSS and classes ([d2b7d34](https://github.com/HSF/phoenix/commit/d2b7d34f01e7fd7df18f1ab5acaf56ccf49610fc))
- **app:** show overlays in SS mode ([364e643](https://github.com/HSF/phoenix/commit/364e6434ced3bfab11a435428693cb8149bbd89b))
- **app:** use node v14 because of @angular/animations@12 ([627edc9](https://github.com/HSF/phoenix/commit/627edc9a6f684826d2fd73a95c9964218c9d55f4))
- **event-display:** add energy cut, refactor ([000ab78](https://github.com/HSF/phoenix/commit/000ab78534b3d56cb4416358c2345c34d849254d))
- **event-display:** attempt to improve robustness of tracks ([689da29](https://github.com/HSF/phoenix/commit/689da2983c1751fc96709c781704625dab388ed3))
- **event-display:** better debugging info and prettier ([df9ce07](https://github.com/HSF/phoenix/commit/df9ce07837be2a37885bcf8f2c4061f44922b617))
- **event-display:** fix [#289](https://github.com/HSF/phoenix/issues/289) cluster rendering ([1a01248](https://github.com/HSF/phoenix/commit/1a01248cb0940e63273ee89c6317d9acda870759))
- **event-display:** fix collision animation ([3e5d80d](https://github.com/HSF/phoenix/commit/3e5d80da441996aa5f905382125ff37b69ff02a3))
- **event-display:** fix eta calculation for JiveXML ([6dbd797](https://github.com/HSF/phoenix/commit/6dbd797c865a87a3fa9736861bd2a1fe4ff258fd))
- **event-display:** fix phoenix menu node types ([1af6ae2](https://github.com/HSF/phoenix/commit/1af6ae26964fb3a780a074378c5202ee6c9fe0a4))
- **event-display:** fix too many params for hits ([8b994a7](https://github.com/HSF/phoenix/commit/8b994a7014db6c72973ded26db4e8bd7e664298f))
- **event-display:** fixes and improvements for track import from JiveXML ([c92d65f](https://github.com/HSF/phoenix/commit/c92d65f9cfc5dc788f42be71b98cea05e2174561))
- **event-display:** persist cuts when collection is toggled ([1dd0431](https://github.com/HSF/phoenix/commit/1dd0431b996d596789f5ab501477a189e327901e))
- **event-display:** properly display the PlanarCalorimeters ([f41920b](https://github.com/HSF/phoenix/commit/f41920b7cb3b88113b02309f2c72463f25d0978f))
- **event-display:** random colors for collections and fix color by vertex ([303187a](https://github.com/HSF/phoenix/commit/303187a9ccdd6ea30478ebb567da4c53fa88af3b))
- **event-display:** rk-helper should use CoordinateHelper ([6085f50](https://github.com/HSF/phoenix/commit/6085f50a52a8c1fa252833b2c868b2bc5dce227d))
- **event-display:** use line animation for line hit ([df425ee](https://github.com/HSF/phoenix/commit/df425eeb3d3d6e2c2c9490fd1d6b399f7ea31f99))
- fix misc errors and improve styles ([124a272](https://github.com/HSF/phoenix/commit/124a272fdb2ae75ee5883abdbfb5a2cfb2ef9251))

### Features

- **app:** ability to toggle background in overlay view ([aeee757](https://github.com/HSF/phoenix/commit/aeee757adfe25491b866d82758b7e5464ad8c88a))
- **app:** add embed in sharable link constructor ([8a0c0b1](https://github.com/HSF/phoenix/commit/8a0c0b1b423e7c7b8dd6935a266d6158a8fc5125))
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
- **event-display:** add color by vertex options ([d2e0547](https://github.com/HSF/phoenix/commit/d2e05475e87b08934a4a5b3c40de9956d7d58afe))
- **event-display:** add color options to tracks collections ([90aea3c](https://github.com/HSF/phoenix/commit/90aea3cec7d080e976299602bf0f113ba6dcba1b))
- **event-display:** add docs for color options class ([6cd5d53](https://github.com/HSF/phoenix/commit/6cd5d5346189f6d19a22b371bbd9b34804607af9))
- **event-display:** add embed option to URL ([cb68283](https://github.com/HSF/phoenix/commit/cb68283a50d34184a5ff80a4776d38aa6a595851))
- **event-display:** add function to animate scene ([a411631](https://github.com/HSF/phoenix/commit/a4116311228465c27df7fa0d706e0aa09c40c36b))
- **event-display:** add momentum color options UI ([f1d2cef](https://github.com/HSF/phoenix/commit/f1d2cefae0ad0f07c4a84acbdf0d28c3b6f3932c))
- **event-display:** add types for Phoenix menu configs ([68f3d45](https://github.com/HSF/phoenix/commit/68f3d456b711579553ecd83d6ef6876bf707c8cd))
- **event-display:** code improvement for momentum sliders ([1a17e99](https://github.com/HSF/phoenix/commit/1a17e99de30fae75bb0a35ba15a584786f3020f6))
- **event-display:** complete types for phoenix menu node ([cc04d5a](https://github.com/HSF/phoenix/commit/cc04d5aca11258b5f8ff23ae7b5863f21f7eddd9))
- **event-display:** improve preset animation ([2371f75](https://github.com/HSF/phoenix/commit/2371f75ed224bd26ffbfb88a299daf7c5ce16543))
- update all packages ([7d2eb64](https://github.com/HSF/phoenix/commit/7d2eb6422375801de66642d7d8be3b26551af551))
- **event-display:** create coloring manager and color tracks by properties ([c446567](https://github.com/HSF/phoenix/commit/c4465674ef2dc745473e9d2c402eacda29d343fb))
- **event-display:** divide collection config options into child nodes ([2e52c22](https://github.com/HSF/phoenix/commit/2e52c22f84e748b310262c12c41678d5de55915b))
- **event-display:** highly optimize and generalize color by options ([595d9e5](https://github.com/HSF/phoenix/commit/595d9e5297d753db972801e59c4221748a1105f2))
- **event-display:** implement color by momentum ([9222e04](https://github.com/HSF/phoenix/commit/9222e04c295ac674f015d43bde2ae2a90ccbf61d))
- **event-display:** implement embed menu ([872f708](https://github.com/HSF/phoenix/commit/872f7085aabdaa952f0cffb5bab82e7a021582fb))
- **event-display:** improve color manager code ([3839578](https://github.com/HSF/phoenix/commit/38395787549dbdfe6028a194efb09f34f41ee611))
- **event-display:** only show selected color by options ([3041166](https://github.com/HSF/phoenix/commit/3041166ccc64609501d867471277687b17383b97))
- **event-display:** type changes for phoenix menu ([9a79692](https://github.com/HSF/phoenix/commit/9a79692d56298e1b6713521026b9f64349e722aa))
- **event-display:** use child node for collection's color options ([8559830](https://github.com/HSF/phoenix/commit/8559830f4ad2d6463dfc463fa19d2d6265c42dc6))
- **event-display:** use class for color options in UI ([4acca1a](https://github.com/HSF/phoenix/commit/4acca1a801c9650b96518654e79488c5637da503))
- **event-dosplay:** improve processing of PlanarCaloCells in Phoenix loader ([5a8fe9f](https://github.com/HSF/phoenix/commit/5a8fe9f3f431611760f56806900c132ad3e36b03))

# [1.9.0](https://github.com/HSF/phoenix/compare/v1.7.0...v1.9.0) (2021-05-16)

### Bug Fixes

- **app:** add correct LHCb event data file ([4e0799a](https://github.com/HSF/phoenix/commit/4e0799af834b2b348afbaeb9abd42d434ed9f7a3))
- **app:** automatically load the new LHCb data file ([7b778ba](https://github.com/HSF/phoenix/commit/7b778ba4784bfecd045dba3933d350774e5e3f0a))
- **app:** fix fullscreen test ([be477a0](https://github.com/HSF/phoenix/commit/be477a0d0dc1f44a3e0ea68a92b5d0c642cd617a))
- **app:** remove redundant CSS and classes ([d2b7d34](https://github.com/HSF/phoenix/commit/d2b7d34f01e7fd7df18f1ab5acaf56ccf49610fc))
- **app:** show overlays in SS mode ([364e643](https://github.com/HSF/phoenix/commit/364e6434ced3bfab11a435428693cb8149bbd89b))
- **event-display:** add energy cut, refactor ([000ab78](https://github.com/HSF/phoenix/commit/000ab78534b3d56cb4416358c2345c34d849254d))
- **event-display:** attempt to improve robustness of tracks ([689da29](https://github.com/HSF/phoenix/commit/689da2983c1751fc96709c781704625dab388ed3))
- **event-display:** better debugging info and prettier ([df9ce07](https://github.com/HSF/phoenix/commit/df9ce07837be2a37885bcf8f2c4061f44922b617))
- **event-display:** fix [#289](https://github.com/HSF/phoenix/issues/289) cluster rendering ([1a01248](https://github.com/HSF/phoenix/commit/1a01248cb0940e63273ee89c6317d9acda870759))
- **event-display:** fix eta calculation for JiveXML ([6dbd797](https://github.com/HSF/phoenix/commit/6dbd797c865a87a3fa9736861bd2a1fe4ff258fd))
- **event-display:** fix phoenix menu node types ([1af6ae2](https://github.com/HSF/phoenix/commit/1af6ae26964fb3a780a074378c5202ee6c9fe0a4))
- **event-display:** fixes and improvements for track import from JiveXML ([c92d65f](https://github.com/HSF/phoenix/commit/c92d65f9cfc5dc788f42be71b98cea05e2174561))
- **event-display:** properly display the PlanarCalorimeters ([f41920b](https://github.com/HSF/phoenix/commit/f41920b7cb3b88113b02309f2c72463f25d0978f))
- **event-display:** rk-helper should use CoordinateHelper ([6085f50](https://github.com/HSF/phoenix/commit/6085f50a52a8c1fa252833b2c868b2bc5dce227d))

### Features

- **app:** add embed in sharable link constructor ([8a0c0b1](https://github.com/HSF/phoenix/commit/8a0c0b1b423e7c7b8dd6935a266d6158a8fc5125))
- **app:** add experiment link to embed menu ([1bc14f9](https://github.com/HSF/phoenix/commit/1bc14f94edfa87bb6c752bc009ed790b54f3cf5e))
- **app:** add load progress based on number of loaded items ([20ef288](https://github.com/HSF/phoenix/commit/20ef288ee3ade9f1c6535e225c992993b62f6b01))
- **app:** add loading progress to all experiments ([b557cfb](https://github.com/HSF/phoenix/commit/b557cfb42710eeccc8182f9d2c4c6e45ecc25eb9))
- **app:** add more options to embed menu ([575d29a](https://github.com/HSF/phoenix/commit/575d29ad1becbfaa4ce96371cc2bc77ffda3e474))
- **app:** allow content in UI menu and display items in a straight row ([e3d83ea](https://github.com/HSF/phoenix/commit/e3d83ea7e3e7bf43e850e837b61770788747acdb))
- **app:** create embed menu component ([5fe6685](https://github.com/HSF/phoenix/commit/5fe66859c5546dfdcd063097b7a5aaa3fd3acad5))
- **app:** get experiment link dynamically and add tests for embed menu ([cc9590d](https://github.com/HSF/phoenix/commit/cc9590dd2f8d0482ed781603e12780cbfe8c2640))
- **event-display:** add color by vertex options ([d2e0547](https://github.com/HSF/phoenix/commit/d2e05475e87b08934a4a5b3c40de9956d7d58afe))
- **event-display:** add color options to tracks collections ([90aea3c](https://github.com/HSF/phoenix/commit/90aea3cec7d080e976299602bf0f113ba6dcba1b))
- **event-display:** add docs for color options class ([6cd5d53](https://github.com/HSF/phoenix/commit/6cd5d5346189f6d19a22b371bbd9b34804607af9))
- **event-display:** add embed option to URL ([cb68283](https://github.com/HSF/phoenix/commit/cb68283a50d34184a5ff80a4776d38aa6a595851))
- **event-display:** add momentum color options UI ([f1d2cef](https://github.com/HSF/phoenix/commit/f1d2cefae0ad0f07c4a84acbdf0d28c3b6f3932c))
- **event-display:** add types for Phoenix menu configs ([68f3d45](https://github.com/HSF/phoenix/commit/68f3d456b711579553ecd83d6ef6876bf707c8cd))
- **event-display:** code improvement for momentum sliders ([1a17e99](https://github.com/HSF/phoenix/commit/1a17e99de30fae75bb0a35ba15a584786f3020f6))
- **event-display:** complete types for phoenix menu node ([cc04d5a](https://github.com/HSF/phoenix/commit/cc04d5aca11258b5f8ff23ae7b5863f21f7eddd9))
- **event-display:** create coloring manager and color tracks by properties ([c446567](https://github.com/HSF/phoenix/commit/c4465674ef2dc745473e9d2c402eacda29d343fb))
- **event-display:** divide collection config options into child nodes ([2e52c22](https://github.com/HSF/phoenix/commit/2e52c22f84e748b310262c12c41678d5de55915b))
- **event-display:** highly optimize and generalize color by options ([595d9e5](https://github.com/HSF/phoenix/commit/595d9e5297d753db972801e59c4221748a1105f2))
- **event-display:** implement color by momentum ([9222e04](https://github.com/HSF/phoenix/commit/9222e04c295ac674f015d43bde2ae2a90ccbf61d))
- **event-display:** implement embed menu ([872f708](https://github.com/HSF/phoenix/commit/872f7085aabdaa952f0cffb5bab82e7a021582fb))
- **event-display:** improve color manager code ([3839578](https://github.com/HSF/phoenix/commit/38395787549dbdfe6028a194efb09f34f41ee611))
- **event-display:** only show selected color by options ([3041166](https://github.com/HSF/phoenix/commit/3041166ccc64609501d867471277687b17383b97))
- **event-display:** type changes for phoenix menu ([9a79692](https://github.com/HSF/phoenix/commit/9a79692d56298e1b6713521026b9f64349e722aa))
- **event-display:** use child node for collection's color options ([8559830](https://github.com/HSF/phoenix/commit/8559830f4ad2d6463dfc463fa19d2d6265c42dc6))
- **event-display:** use class for color options in UI ([4acca1a](https://github.com/HSF/phoenix/commit/4acca1a801c9650b96518654e79488c5637da503))
- **event-dosplay:** improve processing of PlanarCaloCells in Phoenix loader ([5a8fe9f](https://github.com/HSF/phoenix/commit/5a8fe9f3f431611760f56806900c132ad3e36b03))

# [1.8.0](https://github.com/HSF/phoenix/compare/v1.7.0...v1.8.0) (2021-05-01)

### Bug Fixes

- **app:** remove redundant CSS and classes ([d2b7d34](https://github.com/HSF/phoenix/commit/d2b7d34f01e7fd7df18f1ab5acaf56ccf49610fc))
- **app:** show overlays in SS mode ([364e643](https://github.com/HSF/phoenix/commit/364e6434ced3bfab11a435428693cb8149bbd89b))
- **event-display:** better debugging info and prettier ([df9ce07](https://github.com/HSF/phoenix/commit/df9ce07837be2a37885bcf8f2c4061f44922b617))
- **event-display:** fix [#289](https://github.com/HSF/phoenix/issues/289) cluster rendering ([1a01248](https://github.com/HSF/phoenix/commit/1a01248cb0940e63273ee89c6317d9acda870759))
- **event-display:** fixes and improvements for track import from JiveXML ([c92d65f](https://github.com/HSF/phoenix/commit/c92d65f9cfc5dc788f42be71b98cea05e2174561))
- **event-display:** rk-helper should use CoordinateHelper ([6085f50](https://github.com/HSF/phoenix/commit/6085f50a52a8c1fa252833b2c868b2bc5dce227d))

### Features

- **app:** add embed in sharable link constructor ([8a0c0b1](https://github.com/HSF/phoenix/commit/8a0c0b1b423e7c7b8dd6935a266d6158a8fc5125))
- **app:** add experiment link to embed menu ([1bc14f9](https://github.com/HSF/phoenix/commit/1bc14f94edfa87bb6c752bc009ed790b54f3cf5e))
- **app:** add load progress based on number of loaded items ([20ef288](https://github.com/HSF/phoenix/commit/20ef288ee3ade9f1c6535e225c992993b62f6b01))
- **app:** add loading progress to all experiments ([b557cfb](https://github.com/HSF/phoenix/commit/b557cfb42710eeccc8182f9d2c4c6e45ecc25eb9))
- **app:** add more options to embed menu ([575d29a](https://github.com/HSF/phoenix/commit/575d29ad1becbfaa4ce96371cc2bc77ffda3e474))
- **app:** allow content in UI menu and display items in a straight row ([e3d83ea](https://github.com/HSF/phoenix/commit/e3d83ea7e3e7bf43e850e837b61770788747acdb))
- **app:** create embed menu component ([5fe6685](https://github.com/HSF/phoenix/commit/5fe66859c5546dfdcd063097b7a5aaa3fd3acad5))
- **app:** get experiment link dynamically and add tests for embed menu ([cc9590d](https://github.com/HSF/phoenix/commit/cc9590dd2f8d0482ed781603e12780cbfe8c2640))
- **event-display:** add color options to tracks collections ([90aea3c](https://github.com/HSF/phoenix/commit/90aea3cec7d080e976299602bf0f113ba6dcba1b))
- **event-display:** add docs for color options class ([6cd5d53](https://github.com/HSF/phoenix/commit/6cd5d5346189f6d19a22b371bbd9b34804607af9))
- **event-display:** add embed option to URL ([cb68283](https://github.com/HSF/phoenix/commit/cb68283a50d34184a5ff80a4776d38aa6a595851))
- **event-display:** add momentum color options UI ([f1d2cef](https://github.com/HSF/phoenix/commit/f1d2cefae0ad0f07c4a84acbdf0d28c3b6f3932c))
- **event-display:** code improvement for momentum sliders ([1a17e99](https://github.com/HSF/phoenix/commit/1a17e99de30fae75bb0a35ba15a584786f3020f6))
- **event-display:** create coloring manager and color tracks by properties ([c446567](https://github.com/HSF/phoenix/commit/c4465674ef2dc745473e9d2c402eacda29d343fb))
- **event-display:** divide collection config options into child nodes ([2e52c22](https://github.com/HSF/phoenix/commit/2e52c22f84e748b310262c12c41678d5de55915b))
- **event-display:** highly optimize and generalize color by options ([595d9e5](https://github.com/HSF/phoenix/commit/595d9e5297d753db972801e59c4221748a1105f2))
- **event-display:** implement color by momentum ([9222e04](https://github.com/HSF/phoenix/commit/9222e04c295ac674f015d43bde2ae2a90ccbf61d))
- **event-display:** implement embed menu ([872f708](https://github.com/HSF/phoenix/commit/872f7085aabdaa952f0cffb5bab82e7a021582fb))
- **event-display:** use child node for collection's color options ([8559830](https://github.com/HSF/phoenix/commit/8559830f4ad2d6463dfc463fa19d2d6265c42dc6))
- **event-display:** use class for color options in UI ([4acca1a](https://github.com/HSF/phoenix/commit/4acca1a801c9650b96518654e79488c5637da503))

# [1.7.0](https://github.com/EdwardMoyse/phoenix/compare/v1.6.1...v1.7.0) (2021-04-21)

### Bug Fixes

- **event-display:** attempt to improve the output of the track extension by removing close hits ([5bdc562](https://github.com/EdwardMoyse/phoenix/commit/5bdc5623a2c4ef01a97143d12d9c396dbc57cfa3))
- **event-display:** fix drawing of hits ([db3ca8b](https://github.com/EdwardMoyse/phoenix/commit/db3ca8b671bf2fa6bdf2831b8b5641cff74cf5a8))
- **event-display:** handle older json hit format again ([edcd567](https://github.com/EdwardMoyse/phoenix/commit/edcd56770fcb865d39592cb3f4d130cd26b3919a))

### Features

- **app:** option for custom import handlers ([99b161e](https://github.com/EdwardMoyse/phoenix/commit/99b161e76109fb2b99031a35ac72fbe31596f44b))
- **app:** support for importing with LHCb loader ([8c6bd89](https://github.com/EdwardMoyse/phoenix/commit/8c6bd89bafcd3f4123365f36f36f49d83f4352d8))

## [1.6.1](https://github.com/HSF/phoenix/compare/v1.6.0...v1.6.1) (2021-04-19)

### Bug Fixes

- **app:** update three.js for phoenix-ui-components ([6f5af5e](https://github.com/HSF/phoenix/commit/6f5af5edd5450d7143bd94de00c2186bd3b8d87e))
- **event-display:** animation event with clipping because of maximum callstack reached ([e5d6639](https://github.com/HSF/phoenix/commit/e5d6639ca5698162160d4d64545916087dd5f066))

# [1.6.0](https://github.com/HSF/phoenix/compare/v1.5.0...v1.6.0) (2021-04-18)

### Bug Fixes

- **app:** add sphericalToCartesian method ([bbea6b0](https://github.com/HSF/phoenix/commit/bbea6b03023cc56b5572684ec3cfaeb8cf3f0e7f))
- **app:** consistent input styling and fix share icon ([2e3455d](https://github.com/HSF/phoenix/commit/2e3455dd58c2c6f6bd0018651073a52f46716de4))
- **app:** event selection should show current event ([a65d8ac](https://github.com/HSF/phoenix/commit/a65d8ac2feebf140181f20a81098b6174212ae32))
- **app:** improve icons svg code ([d944837](https://github.com/HSF/phoenix/commit/d944837b0ba1c97ef8441599b6447b7ffbd56aec))
- **app:** revert added URL options and UI components package.json ([96f0649](https://github.com/HSF/phoenix/commit/96f06498b58a87e2fa035e94bb76b05f13aaaa75))
- **app:** update the ATLAS default configuration ([eadbd59](https://github.com/HSF/phoenix/commit/eadbd59bb674af2d23cf0fc32b56c3483c12953b))
- **event-display:** add back in geometrical limits for clusters ([0b95e5b](https://github.com/HSF/phoenix/commit/0b95e5b9263442df35f0af6f88694e7e5ee90e90))
- **event-display:** add eta and phi cuts for tracks ([f8a0080](https://github.com/HSF/phoenix/commit/f8a0080b3ddd8ca79ff49ae1aa1faab66b6b4e56))
- **event-display:** add missing docs ([c9781e5](https://github.com/HSF/phoenix/commit/c9781e5c0f876ea752a07178f072d82c45f50846))
- **event-display:** add missing documentation ([236bdf4](https://github.com/HSF/phoenix/commit/236bdf48b49ad0538461ac636bcbf130ef4349f9))
- **event-display:** calocluster eta position was wrong. ([66cbbc0](https://github.com/HSF/phoenix/commit/66cbbc03b5592775ee1971b0f181aaf5319636f3))
- **event-display:** cleanup JixeXML loader ([6a834e8](https://github.com/HSF/phoenix/commit/6a834e8bb3ebfbb67110e3f2e5459fc88c11d6e8))
- **event-display:** prettier fixes ([7528ee0](https://github.com/HSF/phoenix/commit/7528ee0c372c23418795866a3e041bbbb5e48d26))
- **event-display:** run prettier (again) ([f279898](https://github.com/HSF/phoenix/commit/f279898dd34fe2e79774611397e1860f761f0b54))
- **event-display:** update default configuration ([b21cd72](https://github.com/HSF/phoenix/commit/b21cd7291ecacafa3764e16fcbf0ed75d783027f))
- **event-display:** use BufferGeometry for CMS objects with new three.js update ([b8e88b8](https://github.com/HSF/phoenix/commit/b8e88b8f88ba543fdbe43c95edf9955efd570780))

### Features

- **app:** add calibration event for ATLAS ([8e6ffcb](https://github.com/HSF/phoenix/commit/8e6ffcb23c424d0e702a2c9eb0595be9fe33a20d))
- **app:** bind clipping state with UI menu ([40bbba0](https://github.com/HSF/phoenix/commit/40bbba07311d6c23b59d5d5409d190c2721bc395))
- **app:** complete dialog for share link and embed ([50c2584](https://github.com/HSF/phoenix/commit/50c2584107d132e8f7161c28ce4d88479e30c4ed))
- **app:** create component for shareable link constructor ([181dfa8](https://github.com/HSF/phoenix/commit/181dfa8b0d05888f89a27f4640466f9b57c06568))
- **app:** don't show hits in collection info ([c550a41](https://github.com/HSF/phoenix/commit/c550a41860c97a223527ecc2da4e66fb644a0844))
- **app:** fix link creation and improve link constructor ([2cedfec](https://github.com/HSF/phoenix/commit/2cedfeceb99b2d105bd603b8290b15fcfe5cdf0e))
- **app:** setup link share form ([b10bb7a](https://github.com/HSF/phoenix/commit/b10bb7aa14e373191bea6508d723c79c42c3f2b3))
- **event-display:** ability to remove geometry in Phoenix menu ([7d90d72](https://github.com/HSF/phoenix/commit/7d90d72e4c17776855946cc3a4d80149242c4a4f))
- **event-display:** ability to scale CaloClusters ([ff666e2](https://github.com/HSF/phoenix/commit/ff666e2c8455dbf0316e220f008bf45bccb22228))
- **event-display:** add ability to scale clusters in just one direction ([5a562ab](https://github.com/HSF/phoenix/commit/5a562ab6d7d8a228d5c69ea5454a597372810e48)), closes [#257](https://github.com/HSF/phoenix/issues/257)
- **event-display:** add coordinate helper ([57e438f](https://github.com/HSF/phoenix/commit/57e438fd8ba22e525595a72425d9000c82988dc1))
- **event-display:** add guidelines and simplify some coordinate transformations ([56f94f0](https://github.com/HSF/phoenix/commit/56f94f043b5bdf5e521c05e0bc058186c78270ad))
- **event-display:** Add missing energy ([6ef17d0](https://github.com/HSF/phoenix/commit/6ef17d07d8101da845b7efa0eb6698d99490bcd8))
- **event-display:** add opacity and wireframe for CaloClusters ([85d4a14](https://github.com/HSF/phoenix/commit/85d4a14ab1afc4518684128619824f46eda3aa9d))
- **event-display:** add support for HitLines ([455f536](https://github.com/HSF/phoenix/commit/455f536a201a3bd228ac2c97bec3f45b3e769620))
- **event-display:** add types for dat.GUI ([7632a18](https://github.com/HSF/phoenix/commit/7632a180c79d2cb04fc1ec82a580bc166ab9ed4a))
- **event-display:** create an active observable variable ([854e543](https://github.com/HSF/phoenix/commit/854e5439a1ebeba80940989a716338f1542984db))
- **event-display:** improve grid lines ([ca3cc2f](https://github.com/HSF/phoenix/commit/ca3cc2fa98c2bfc6f43bc6a459d7da273e6afc5a))
- **event-display:** improve handling of UI menus in UI manager ([b7a324a](https://github.com/HSF/phoenix/commit/b7a324a6643a2e191483d9925ea467afb933def8))
- **event-display:** introduce new URL options and improve handling them ([f7cd6b4](https://github.com/HSF/phoenix/commit/f7cd6b4b6059db82900bc9a0245d8365a5917e8b))
- **event-display:** JiveXML : add support for more hit types ([bbcdf0c](https://github.com/HSF/phoenix/commit/bbcdf0c3ae090b693fa5fa3cf02c78fe2c50bf16))
- **event-display:** keep state of event data folder on event switch ([b52282f](https://github.com/HSF/phoenix/commit/b52282ff038d081ed752ab6c85d08bcc7145c822))
- **event-display:** make Phoenix available in browser without a namespace ([5389282](https://github.com/HSF/phoenix/commit/5389282be8018191426da02140cd29dcdbf2b726))
- **event-display:** move opacity and wireframing to collection level ([6486982](https://github.com/HSF/phoenix/commit/6486982fbfdca3a8e51d05afd14804e86bb9fb14))
- **event-display:** Remove LineHits and use hits to extend tracks ([30b5160](https://github.com/HSF/phoenix/commit/30b5160ce9db8cbe800b3393271224a014b0aecf))
- **event-display:** restructure phoenix-event-display ([2e16371](https://github.com/HSF/phoenix/commit/2e163718ce32dd0713100f632127ac0a2cca8238))
- **event-display:** separate dat.GUI UI menu ([29093a2](https://github.com/HSF/phoenix/commit/29093a22737e3c9771dc4b5ca52569962b994771))
- **event-display:** separate Phoenix menu UI from UI manager ([5743adc](https://github.com/HSF/phoenix/commit/5743adcd4b6f3fb16dac3be6211450f2f04b94d3))
- **event-display:** split dat.GUI menu options ([45a0123](https://github.com/HSF/phoenix/commit/45a0123892092c9397a80b5c99bb9d5c156aa0b1))
- **event-display:** start splitting UI manager ([56ff275](https://github.com/HSF/phoenix/commit/56ff275013772e958818c3100165587aa244173f))
- **event-display:** use run and event number and file name for config json ([03a1de4](https://github.com/HSF/phoenix/commit/03a1de4056c8e9acb29307b2efb906ac7e782201))
- upgrade all packages except three.js ([8e2eff4](https://github.com/HSF/phoenix/commit/8e2eff4b58e02f19cefd3e02e7edf92a81474783))
- upgrade three.js except for CMSObjects ([0b2dd8a](https://github.com/HSF/phoenix/commit/0b2dd8a8860ed49feb16a247b52aa0b21452a251))

# [1.5.0](https://github.com/HSF/phoenix/compare/v1.4.1...v1.5.0) (2021-03-24)

### Bug Fixes

- **app:** clean index.html ([ebb2324](https://github.com/HSF/phoenix/commit/ebb2324fc32625ed55492817036542a55d3f5481))
- **event-display:** catch VR request session error ([d2874b8](https://github.com/HSF/phoenix/commit/d2874b8aed6f0647f5ccb11bfade1f9c1bc1f29c))
- **event-display:** fix jsroot loading root file ([8cbcaa5](https://github.com/HSF/phoenix/commit/8cbcaa5d2e4ba89940d65d217e302e7500305641))
- **event-display:** handle tracks with no positions ([3b1991c](https://github.com/HSF/phoenix/commit/3b1991c9789607beb69374bf963b8d49eea310b6))
- **event-display:** improve renderer init ([a8f8353](https://github.com/HSF/phoenix/commit/a8f83533970cfa9129ba015b5903eb7c832d7b94))
- **event-display:** remove optimize controls function ([266af04](https://github.com/HSF/phoenix/commit/266af044e8d719732bb2dc197ec8a7b3cadc00cd))
- **event-display:** remove redundant import ([359d353](https://github.com/HSF/phoenix/commit/359d3533d275f7871cc794a6c2ff13753618f9fa))
- **event-display:** use per physics object color and not collection color ([ac0c4f1](https://github.com/HSF/phoenix/commit/ac0c4f149c36568b5f172d24656c7d754df7b635))
- remove JSROOT source files from repo ([7bcd7ba](https://github.com/HSF/phoenix/commit/7bcd7bad7bca398242697828ae3189927ff37e89))

### Features

- **app:** ability to import ig archive in CMS ([9540af5](https://github.com/HSF/phoenix/commit/9540af5d08ab2867e6ef0496a1bd1e3215e91af7))
- **app:** add ability to import zip with both jivexml and json ([5d62da8](https://github.com/HSF/phoenix/commit/5d62da8aed3621adfff3f8a712e27ff6978efb22))
- **app:** Add more realistic geometry for ATLAS ([d207bad](https://github.com/HSF/phoenix/commit/d207bad4f72f9ae5e423c61fa7dc56eebc99c3b7))
- **app:** allow loading compressed jivexml (multiple files) ([d4f3cc7](https://github.com/HSF/phoenix/commit/d4f3cc7a7a5f8e5f2f7e94ce0cc99165debd9952))
- **app:** allow loading compressed json event data (multiple files) ([360fb20](https://github.com/HSF/phoenix/commit/360fb20d75f793131cf22471cf6a2db959f5c1f0))
- **app:** dont process zip through json or jivexml import ([17b4e85](https://github.com/HSF/phoenix/commit/17b4e8587ac7743b9c556c73fa3a48862e9ad4ef))
- **app:** dynamically define supported event formats for io import ([1449cbe](https://github.com/HSF/phoenix/commit/1449cbedec631f4c0d69ad35129c64a949e493e4))
- **app:** make event data io options configurable ([989ac0e](https://github.com/HSF/phoenix/commit/989ac0ec0a50b9130fc01613735eb1f3c4b226e4))
- add missed files in .dockerignore ([11af19c](https://github.com/HSF/phoenix/commit/11af19ce8c4612db3944bc35ff44b984aefeed67))
- update Dockerfile to reduce size ([8d81af2](https://github.com/HSF/phoenix/commit/8d81af2a0124a2913bb224333f821150dc23a5c0))
- **event-display:** resize canvas with window resize ([5ea04f1](https://github.com/HSF/phoenix/commit/5ea04f174b5adbe54af0aa4663466c5b6291c0a2))
- **event-display:** update to use CDN for JSROOT ([2fa310f](https://github.com/HSF/phoenix/commit/2fa310fc0171bd19e0ec1b75322eba6b532e5bfe))
- **event-display:** use latest version of JSROOT ([fbd584e](https://github.com/HSF/phoenix/commit/fbd584edb3dbfd436cdbe18a876c59ec05e43aa4))

## [1.4.1](https://github.com/HSF/phoenix/compare/v1.4.0...v1.4.1) (2021-02-26)

**Note:** Version bump only for package root

# [1.4.0](https://github.com/HSF/phoenix/compare/v1.3.0...v1.4.0) (2021-02-16)

### Bug Fixes

- **event-display:** disable keyboard controls when typing ([4f80bd6](https://github.com/HSF/phoenix/commit/4f80bd6c972f2e1291bc62015870ac9b08c077ef))
- **event-display:** improve object selection from uuid and label input ([3475836](https://github.com/HSF/phoenix/commit/3475836eacca1485f6dddab8dc049bbb605a5e27))
- **event-display:** persist toggle state of phoenix menu node children ([e96136b](https://github.com/HSF/phoenix/commit/e96136b8bade393d336a74c607db18d19d139e96))
- **event-display:** remove rollup config and fix globalThis usage ([e6f69a0](https://github.com/HSF/phoenix/commit/e6f69a0e47856dc38409eaea3030595fa5c3065d))

### Features

- **app:** ability to add label ([cccd3ed](https://github.com/HSF/phoenix/commit/cccd3ed22583dd9061e09a1c8cf455ee60db7a22))
- **app:** add label icon and form ([a65a83e](https://github.com/HSF/phoenix/commit/a65a83ece414ae86e5ed66bbb1f97a97a0bd09e7))
- **app:** put overlay widgets in a container ([2bd20a8](https://github.com/HSF/phoenix/commit/2bd20a8da319f92460baa873e35e0af2829f3cd7))
- **event-display:** ability to add 3D label text ([c9d4880](https://github.com/HSF/phoenix/commit/c9d4880c2ef97ee07f16a30ef17c80279c853de3))
- **event-display:** add labels configuration to dat.GUI menu ([d677089](https://github.com/HSF/phoenix/commit/d677089d49a5fedee4b23bcc690690decef5f8a2))
- **event-display:** add labels to UI configuration ([d90e3a6](https://github.com/HSF/phoenix/commit/d90e3a6435e869138417f2bff705f4fde4825d5a))
- **event-display:** add size and color options for labels ([3ce675f](https://github.com/HSF/phoenix/commit/3ce675f3da5db67a40f32be7f011c393a98055c2))
- **event-display:** better handling of labels object ([e10a68d](https://github.com/HSF/phoenix/commit/e10a68d91cb18e82debd470a2dff643b41031d85))
- **event-display:** complete setup with webpack for browser ([3f6367f](https://github.com/HSF/phoenix/commit/3f6367fa52cdb0b116b93428b03a97e4b816f094))
- **event-display:** complete support to save and load labels ([2219a3e](https://github.com/HSF/phoenix/commit/2219a3e60ef8bda46e4f1c6d1fa219a21e96451a))
- **event-display:** create a url options manager for url options ([fe0b2e6](https://github.com/HSF/phoenix/commit/fe0b2e66ff5485821620d53870a394d52cc1a460))
- **event-display:** create generic function for getting object position ([8d7b160](https://github.com/HSF/phoenix/commit/8d7b160b1e70df425f4626a5d3c89320d4571de4))
- **event-display:** delete label on empty value and change add label icon ([3756330](https://github.com/HSF/phoenix/commit/3756330d06c459662a0e99d447e5984ebea87e27))
- **event-display:** make label always look at camera ([0837334](https://github.com/HSF/phoenix/commit/08373349a7c5a47c10ec22a58bd6337823f02214))
- **event-display:** set up add label to object functions ([db261a6](https://github.com/HSF/phoenix/commit/db261a6fe5b770f912bef080f1ceec6374a81d08))
- **event-display:** setup webpack for browser bundle ([dc05ed9](https://github.com/HSF/phoenix/commit/dc05ed9cad08d99f2a2e8c27b97257a8d3ff11f1))
- **event-display:** support to hide widgets through URL ([cb2ec40](https://github.com/HSF/phoenix/commit/cb2ec4096b7cba0c1516d14b6f32e294673818a6))
- **event-display:** use optional chaining for hide widgets url option ([c991e54](https://github.com/HSF/phoenix/commit/c991e54dc4dbeb7a85228217317cda08835e5c16))
- **event-display:** Use types for phoenix menu configuration ([79e6d7c](https://github.com/HSF/phoenix/commit/79e6d7c17e4a78f9a571c0eba98eacf76906c029))
- **event-display:** working labels object ([60269f7](https://github.com/HSF/phoenix/commit/60269f78eb0c384bd628680c93ae94919b2d08d9))
- set up docker ([de312d9](https://github.com/HSF/phoenix/commit/de312d97e66d27e863ff4fbbb90f2b3897edffb7))
- Update Angular and all packages to latest ([f4c2e31](https://github.com/HSF/phoenix/commit/f4c2e31207e890436a6387e2e34ef31e3d0c48a6))

# [1.3.0](https://github.com/HSF/phoenix/compare/v1.2.0...v1.3.0) (2021-01-16)

### Bug Fixes

- **app:** fix PR status update ([64acd74](https://github.com/HSF/phoenix/commit/64acd748759024f8f908b6d9c4053119ad98a510))
- **app:** fix tugboat setup ([4398014](https://github.com/HSF/phoenix/commit/439801453a64d27fb432f8a85a7a4058fe768993))
- **app:** improve IO code ([a09be14](https://github.com/HSF/phoenix/commit/a09be1491f1357bd3c5925d6f6bba7d101dd6e94))
- **app:** make import words consistent ([08e771d](https://github.com/HSF/phoenix/commit/08e771d4bb76873ed6931f8aee485925c7f34889))
- **app:** minor test improvements ([8a0d5cf](https://github.com/HSF/phoenix/commit/8a0d5cf26ad06302ae7d6879863aad8dcd17e0ba))
- **app:** PR deployment status description update ([0e1210e](https://github.com/HSF/phoenix/commit/0e1210ecfdfa7c639528d5c9f4fa7bffcfb3d356))
- **app:** surge fixes ([613bfce](https://github.com/HSF/phoenix/commit/613bfce2734510504408f03b841ad4bbefff04c8))
- **app:** upgrade to ngx-slider ([6c9b928](https://github.com/HSF/phoenix/commit/6c9b9282fbb1832105dbbd1b54255b9f542ce859))
- **event-display:** assign the right name to geometry ([b7e8da0](https://github.com/HSF/phoenix/commit/b7e8da002548255b0c996ebc91a06918b5819281))
- **event-display:** code improvements ([f94c0e4](https://github.com/HSF/phoenix/commit/f94c0e40384ee95f22ba1a92938cf124a6d89a31))
- **event-display:** fix parsing of GLTF geometry ([dc5d489](https://github.com/HSF/phoenix/commit/dc5d489fd2b2730b9d235851c09baf86d88325d3))
- **event-display:** improve code for hiding tube tracks ([e9f1bc9](https://github.com/HSF/phoenix/commit/e9f1bc9ef454791e567cf83c886f055c4215423c))
- **event-display:** minor script fix ([5139c6e](https://github.com/HSF/phoenix/commit/5139c6e9e9a5a3029cf1e4a6b454c0f4d8cfb42a))
- **event-display:** remove color from obj file userdata ([8ba94e7](https://github.com/HSF/phoenix/commit/8ba94e76955b9d65688ee5aaabb6d4f2d0e854f2))
- **event-display:** revert jasmine spec files ([dc140dd](https://github.com/HSF/phoenix/commit/dc140ddf33b083577782f55f4c2a8187c9501d44))
- **event-display:** try fixing CMSLoader tests ([789da8b](https://github.com/HSF/phoenix/commit/789da8b352620d485e80271283f2a133cf7d3323))

### Features

- **app:** add link command to tugboat config ([d85a0a4](https://github.com/HSF/phoenix/commit/d85a0a414e49eafd404210e87ae1316e19073676))
- **app:** add tugboat config ([67d4c23](https://github.com/HSF/phoenix/commit/67d4c232225db1b7b07cab8ceae5d034e5a3bd12))
- **app:** check if surge available for deployment of PR ([9b4839d](https://github.com/HSF/phoenix/commit/9b4839d791112ff54c5a28a8b77d93240ada81b6))
- **app:** complete initial surge deployment set up ([3cb36a2](https://github.com/HSF/phoenix/commit/3cb36a280ccdbe3f2b1ff0e116fa50ecaadc9649))
- **app:** restyle IO options ([1542808](https://github.com/HSF/phoenix/commit/15428081d748d8e8f548c6d76ef46358d28c82be))
- **app:** set up PR deployment with surge ([520c644](https://github.com/HSF/phoenix/commit/520c6442663f9a8b0047e064d2c8f224d92300a6))
- **app:** support for importing ROOT geometry ([89adb25](https://github.com/HSF/phoenix/commit/89adb258182bf27a22748ddd14a3880de9a89af3))
- **event-display:** display size on selection ([6943f79](https://github.com/HSF/phoenix/commit/6943f792b2eb037dd4ab19b9dc806d75820b2249))
- **event-display:** hide tube tracks on zoom ([7d606b2](https://github.com/HSF/phoenix/commit/7d606b29214e9f080266ad13502fa1092605a00f))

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
- **event-display:** add Edward's controller set up ([a6a1c19](https://github.com/9inpachi/phoenix/commit/a6a1c19d696aff6e6c239fef76dcd3c24f4897a1))
- **event-display:** changes to animation loop for VR ([37df19f](https://github.com/9inpachi/phoenix/commit/37df19f17b0f6d37229e95dacf295e388dcefbd1))
- **event-display:** finally fix VR completely ([4764196](https://github.com/9inpachi/phoenix/commit/4764196e4b64ee3a7d4ff0654373b893018e6e53))
- **event-display:** fix applying multiple cuts at the same time ([8f3e8e1](https://github.com/9inpachi/phoenix/commit/8f3e8e18f42c3f6092e7e89e73da4414e648879f))
- **event-display:** fix applying state for range slider ([c36a222](https://github.com/9inpachi/phoenix/commit/c36a222779a278f9aba6c774f3793e8fc44e0490))
- **event-display:** fix loading and add default view to experiments ([ab8feb4](https://github.com/9inpachi/phoenix/commit/ab8feb45ecd0fba4ae2eb32deb528763f166b5d3))
- **event-display:** initialize cuts with correct values ([e297c98](https://github.com/9inpachi/phoenix/commit/e297c984ecca0a8e0d1ac84389f8c3160b443bec))
- **event-display:** make it possible to flat shade ([dcf6cec](https://github.com/9inpachi/phoenix/commit/dcf6cec2556c4fb880682ac1a3559bfd44050822))
- **event-display:** optimal animation loop set up ([da3ead5](https://github.com/9inpachi/phoenix/commit/da3ead53b2b36e67a7d5604db5428b60ce93bffa))
- **event-display:** optimal render for effects manager ([1975d70](https://github.com/9inpachi/phoenix/commit/1975d701763acfe770a08ca9eba92bf46ae9e035))
- **event-display:** reset clipping on init ([029d526](https://github.com/9inpachi/phoenix/commit/029d526d9ae0bc6933fb6bc07e48efe6dcba2667))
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
- **event-display:** ability to initialize event display without init ([69d3f75](https://github.com/9inpachi/phoenix/commit/69d3f75360575c2202701e0ef28b1bdf0dec5e8a))
- **event-display:** add ability to add parametrised geometry ([04dc545](https://github.com/9inpachi/phoenix/commit/04dc545b3a65d990215ea0980b93ec01d8347a7c))
- **event-display:** add and set up loading manager ([5f0f942](https://github.com/9inpachi/phoenix/commit/5f0f9422156344c5e162cf882872ae9708d6c0bb))
- **event-display:** handle loading better ([9474565](https://github.com/9inpachi/phoenix/commit/9474565a2bc9b3764cb0970df14ed79a1d943a03))
- **event-display:** make loading functions return Promise for async await ([4262a1b](https://github.com/9inpachi/phoenix/commit/4262a1b42a8960e5e81df6bef304388e9d4ac26e))
- **event-display:** support for toggling antialiasing ([48130b2](https://github.com/9inpachi/phoenix/commit/48130b2c53a1c0a8d105f1e81ecf4f0146eb3763))
- **event-display:** use object to simplify configuration ([4b10452](https://github.com/9inpachi/phoenix/commit/4b10452a80aed8e67ddac5d550cc9fd15383bad3))

# [1.1.0](https://github.com/9inpachi/phoenix/compare/v1.0.2...v1.1.0) (2020-11-07)

### Bug Fixes

- **app:** accidentally committed modification to start script ([3a7564f](https://github.com/9inpachi/phoenix/commit/3a7564fea1656fe78f8fcf64e2d2d8f55cdacb0d))
- **app:** accidentally committed modification to start script ([720b991](https://github.com/9inpachi/phoenix/commit/720b991886220c8d9b86f4a3f2b7d7c36f8033d0))
- **app:** cut filter failed if value return was zero ([0a26fea](https://github.com/9inpachi/phoenix/commit/0a26fea050358e0444f6f257b74e9616ce2d0a91))
- **app:** cut should be pT, not mom ([73b7c27](https://github.com/9inpachi/phoenix/commit/73b7c2709bf829516d94e4cf7e90c96b0016fdaf))
- **app:** fix attribute pipe ([0980379](https://github.com/9inpachi/phoenix/commit/09803798a1e5bef8a02e004a63a671d666d0a56a))
- **app:** fix tests ([f87c587](https://github.com/9inpachi/phoenix/commit/f87c5876f5a7a83ef3f0a1cb71ff345b492f4263))
- **app:** fix tests ([fd5c475](https://github.com/9inpachi/phoenix/commit/fd5c4757c575a7c7a3980bd9a12e010e325fa683))
- **app:** fix tests 2 and add assets to phoenix-ui ([3527eb4](https://github.com/9inpachi/phoenix/commit/3527eb4dd91f79a016f3557b6b8b976f52d30307))
- **app:** Formatted correctly ([82aab70](https://github.com/9inpachi/phoenix/commit/82aab70624113b295d0922391c68dbf46eb89501))
- **app:** ignore ng libraries in lerna bootstrap ([eb699c1](https://github.com/9inpachi/phoenix/commit/eb699c1844221577c397764f11495a43a676dd61))
- **app:** pT should always be positive ([3918159](https://github.com/9inpachi/phoenix/commit/3918159781673071085f163ec33f5d346f6e255b))
- **app:** rename phoenix-ui to phoenix-ui-components ([bec982c](https://github.com/9inpachi/phoenix/commit/bec982c5b2361f8b5be99960d9239d6347a2ab86))
- **app:** style encapsulation for components ([e247c33](https://github.com/9inpachi/phoenix/commit/e247c3310a7be95c9d5b15492419dc54a6f11a89))
- **event-display:** add optional chaining to CMS event info (fixes tests) ([5283e9a](https://github.com/9inpachi/phoenix/commit/5283e9a5b52b79409f0aba6db1dbf144946d9d0c))
- **event-display:** fix geometry too big in overlay view ([c7a35db](https://github.com/9inpachi/phoenix/commit/c7a35db8ebbab1922a921425d1c8e9d643c88677))
- **event-display:** fix URL event not working with hash routes ([9eb21f5](https://github.com/9inpachi/phoenix/commit/9eb21f51bd5d21f14d3919def8347d94e4b8c30f))
- **event-display:** Formatted correctly ([b46c49f](https://github.com/9inpachi/phoenix/commit/b46c49f5358f0dc096de0e6698860c0bee132395))
- **event-display:** use optional chaining in CMS loader ([cfb1b6a](https://github.com/9inpachi/phoenix/commit/cfb1b6a9d49a1b812a6e7d569756a4e65899f5b7))
- **phoenix-app:** isolate styles to components ([75f8799](https://github.com/9inpachi/phoenix/commit/75f87997cb7b615dc23d91bf601a737595b945ba))
- **VR:** Fix bugged scene in VR mode ([9efd9ca](https://github.com/9inpachi/phoenix/commit/9efd9ca6cf814109a8901ce0d80eec90fc765c72))

### Features

- **app:** Add a deploy:atlas script. Use hashed routes. ([6716791](https://github.com/9inpachi/phoenix/commit/6716791035da1ec8d5dfc238462dd0476514b3ce))
- **app:** Add a deploy:atlas script. Use hashed routes. ([cf7e1fb](https://github.com/9inpachi/phoenix/commit/cf7e1fbce43f33a86697935136ea6d875b32ee36))
- **app:** change the ATLAS default event ([7953215](https://github.com/9inpachi/phoenix/commit/795321549ebe037e8550a043f746bc3c8cf6b4d6))
- **app:** create phoenix-ui module and fix tests ([aec60ae](https://github.com/9inpachi/phoenix/commit/aec60ae4805a4b7a6acaa02d2490fbda6e70ba82))
- **app:** generalised deploy script ([69962b8](https://github.com/9inpachi/phoenix/commit/69962b803aa964d3fa6ef1bf73f26d87ca1cf985))
- **app:** generalised deploy script ([790107a](https://github.com/9inpachi/phoenix/commit/790107a8a39c2bf10eefca26bee4f9460ab3a0e4))
- **app:** load event from URL query params ([25ea715](https://github.com/9inpachi/phoenix/commit/25ea715ff763f784e838f94f5fff9d87cced21b7))
- **app:** Make the experiment info panel draggable (HSF/phoenix[#157](https://github.com/9inpachi/phoenix/issues/157)) ([ef13974](https://github.com/9inpachi/phoenix/commit/ef139744e3b6b97712472d47873b1d04990b65ae))
- **app:** Option to load config from URL in ATLAS ([1906976](https://github.com/9inpachi/phoenix/commit/1906976f763dcb6d7748037e3f9cf4dd5796b230))
- **app:** refine phoenix-ui and fix test ([2b78c6c](https://github.com/9inpachi/phoenix/commit/2b78c6c51ab9df07b8bfdafad2be61bd5e26992d))
- **app:** Set the ATLAS defaultView ([e2dcfaf](https://github.com/9inpachi/phoenix/commit/e2dcfaf0e5cde1b93597b5a18e063e1733d1a3b0))
- **app:** setting up phoenix components library ([5e98485](https://github.com/9inpachi/phoenix/commit/5e984850db8f073367185eda8f7d78c2823ecfb7))
- **app:** theming support for phoenix-ui-components ([aebf6ed](https://github.com/9inpachi/phoenix/commit/aebf6ed707d8605ba51ad40fa9085925160e7ce7))
- **app:** working phoenix-ui module ([9b4336d](https://github.com/9inpachi/phoenix/commit/9b4336dd6d5453c53b8651a23f12e2f668dd2ae3))
- **app:** yet another MAJOR refactoring ([1261358](https://github.com/9inpachi/phoenix/commit/1261358df183cf8fe83ccd0f8866a558a0d30221))
- **event-display:** add defaultView to configuration ([612205c](https://github.com/9inpachi/phoenix/commit/612205cbeba7ffcec532ab0907b81cbed079b8c0))
- **event-display:** implicitly load event data from URL ([9e3dc20](https://github.com/9inpachi/phoenix/commit/9e3dc20748559a38289a9cf42da40bd85c72a492))
- **event-display:** state manager for managing event display state for save and load ([7d1ca22](https://github.com/9inpachi/phoenix/commit/7d1ca22f5e9bfa430297597b1d4da116eaf075a2))
- **phoenix-app:** setting up library ([31921ba](https://github.com/9inpachi/phoenix/commit/31921ba48158b6defab43b54f827c8950703bb85))

## <small>1.0.2 (2020-10-05)</small>

- Complete deployment set up ([399ac77](https://github.com/9inpachi/phoenix/commit/399ac77))
- Fix lerna prerelease command and add release grad command ([3e671ae](https://github.com/9inpachi/phoenix/commit/3e671ae))

## 1.0.1 (2020-10-05)

### Reverts

- Revert "Not sure what happened here - but re-adding OBJ files." ([8efd512](https://github.com/9inpachi/phoenix/commit/8efd5121d43cd9e2aeb4366f39cda8a684434f46))
- Revert "Adding unit tests to Playground VR component" ([69ed9f0](https://github.com/9inpachi/phoenix/commit/69ed9f0366d9d73e64d7b31556fcff0df32edd87))
- Revert "Updating Angular version" ([259fd76](https://github.com/9inpachi/phoenix/commit/259fd7656f7d52d2ef9d0e0c492935e0590ae030))
