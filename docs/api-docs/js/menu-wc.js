'use strict';

customElements.define('compodoc-menu', class extends HTMLElement {
    constructor() {
        super();
        this.isNormalMode = this.getAttribute('mode') === 'normal';
    }

    connectedCallback() {
        this.render(this.isNormalMode);
    }

    render(isNormalMode) {
        let tp = lithtml.html(`
        <nav>
            <ul class="list">
                <li class="title">
                    <a href="index.html" data-type="index-link">
                        <img alt="" class="img-responsive" data-type="custom-logo" data-src="images/logo-text.svg">
                    </a>
                </li>

                <li class="divider"></li>
                ${ isNormalMode ? `<div id="book-search-input" role="search"><input type="text" placeholder="Type to search"></div>` : '' }
                <li class="chapter">
                    <a data-type="chapter-link" href="index.html"><span class="icon ion-ios-home"></span>Getting started</a>
                    <ul class="links">
                                <li class="link">
                                    <a href="overview.html" data-type="chapter-link">
                                        <span class="icon ion-ios-keypad"></span>Overview
                                    </a>
                                </li>

                            <li class="link">
                                <a href="index.html" data-type="chapter-link">
                                    <span class="icon ion-ios-paper"></span>
                                        README
                                </a>
                            </li>
                        <li class="link">
                            <a href="changelog.html"  data-type="chapter-link">
                                <span class="icon ion-ios-paper"></span>CHANGELOG
                            </a>
                        </li>
                        <li class="link">
                            <a href="license.html"  data-type="chapter-link">
                                <span class="icon ion-ios-paper"></span>LICENSE
                            </a>
                        </li>
                                <li class="link">
                                    <a href="dependencies.html" data-type="chapter-link">
                                        <span class="icon ion-ios-list"></span>Dependencies
                                    </a>
                                </li>
                                <li class="link">
                                    <a href="properties.html" data-type="chapter-link">
                                        <span class="icon ion-ios-apps"></span>Properties
                                    </a>
                                </li>

                    </ul>
                </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#classes-links"' :
                            'data-bs-target="#xs-classes-links"' }>
                            <span class="icon ion-ios-paper"></span>
                            <span>Classes</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="classes-links"' : 'id="xs-classes-links"' }>
                            <li class="link">
                                <a href="classes/ActiveVariable.html" data-type="entity-link" >ActiveVariable</a>
                            </li>
                            <li class="link">
                                <a href="classes/AnimationsManager.html" data-type="entity-link" >AnimationsManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/ARManager.html" data-type="entity-link" >ARManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/ATLASESDLoader.html" data-type="entity-link" >ATLASESDLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/CMSLoader.html" data-type="entity-link" >CMSLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/CMSObjects.html" data-type="entity-link" >CMSObjects</a>
                            </li>
                            <li class="link">
                                <a href="classes/ColorManager.html" data-type="entity-link" >ColorManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/ColorOptions.html" data-type="entity-link" >ColorOptions</a>
                            </li>
                            <li class="link">
                                <a href="classes/CommandRegistry.html" data-type="entity-link" >CommandRegistry</a>
                            </li>
                            <li class="link">
                                <a href="classes/ControlsManager.html" data-type="entity-link" >ControlsManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/CoordinateHelper.html" data-type="entity-link" >CoordinateHelper</a>
                            </li>
                            <li class="link">
                                <a href="classes/Cut.html" data-type="entity-link" >Cut</a>
                            </li>
                            <li class="link">
                                <a href="classes/DatGUIMenuUI.html" data-type="entity-link" >DatGUIMenuUI</a>
                            </li>
                            <li class="link">
                                <a href="classes/Edm4hepJsonLoader.html" data-type="entity-link" >Edm4hepJsonLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/EffectsManager.html" data-type="entity-link" >EffectsManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/EventAutoloader.html" data-type="entity-link" >EventAutoloader</a>
                            </li>
                            <li class="link">
                                <a href="classes/EventDisplay.html" data-type="entity-link" >EventDisplay</a>
                            </li>
                            <li class="link">
                                <a href="classes/ExportManager.html" data-type="entity-link" >ExportManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/Field.html" data-type="entity-link" >Field</a>
                            </li>
                            <li class="link">
                                <a href="classes/ImportManager.html" data-type="entity-link" >ImportManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/InfoLogger.html" data-type="entity-link" >InfoLogger</a>
                            </li>
                            <li class="link">
                                <a href="classes/JiveXMLLoader.html" data-type="entity-link" >JiveXMLLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/JSRootEventLoader.html" data-type="entity-link" >JSRootEventLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/LoadingManager.html" data-type="entity-link" >LoadingManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/PhoenixLoader.html" data-type="entity-link" >PhoenixLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/PhoenixMenuNode.html" data-type="entity-link" >PhoenixMenuNode</a>
                            </li>
                            <li class="link">
                                <a href="classes/PhoenixMenuUI.html" data-type="entity-link" >PhoenixMenuUI</a>
                            </li>
                            <li class="link">
                                <a href="classes/PhoenixObjects.html" data-type="entity-link" >PhoenixObjects</a>
                            </li>
                            <li class="link">
                                <a href="classes/PHYSLITELoader.html" data-type="entity-link" >PHYSLITELoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/PostMessageTransport.html" data-type="entity-link" >PostMessageTransport</a>
                            </li>
                            <li class="link">
                                <a href="classes/PresetView.html" data-type="entity-link" >PresetView</a>
                            </li>
                            <li class="link">
                                <a href="classes/PrettySymbols.html" data-type="entity-link" >PrettySymbols</a>
                            </li>
                            <li class="link">
                                <a href="classes/RendererManager.html" data-type="entity-link" >RendererManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/RKHelper.html" data-type="entity-link" >RKHelper</a>
                            </li>
                            <li class="link">
                                <a href="classes/RungeKutta.html" data-type="entity-link" >RungeKutta</a>
                            </li>
                            <li class="link">
                                <a href="classes/SceneManager.html" data-type="entity-link" >SceneManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/ScriptLoader.html" data-type="entity-link" >ScriptLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/SelectionManager.html" data-type="entity-link" >SelectionManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/SessionManager.html" data-type="entity-link" >SessionManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/SessionPlayer.html" data-type="entity-link" >SessionPlayer</a>
                            </li>
                            <li class="link">
                                <a href="classes/SessionRecorder.html" data-type="entity-link" >SessionRecorder</a>
                            </li>
                            <li class="link">
                                <a href="classes/State.html" data-type="entity-link" >State</a>
                            </li>
                            <li class="link">
                                <a href="classes/StateManager.html" data-type="entity-link" >StateManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/ThreeManager.html" data-type="entity-link" >ThreeManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/TrackmlLoader.html" data-type="entity-link" >TrackmlLoader</a>
                            </li>
                            <li class="link">
                                <a href="classes/TracksMaterial.html" data-type="entity-link" >TracksMaterial</a>
                            </li>
                            <li class="link">
                                <a href="classes/TracksMesh.html" data-type="entity-link" >TracksMesh</a>
                            </li>
                            <li class="link">
                                <a href="classes/UIManager.html" data-type="entity-link" >UIManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/URLOptionsManager.html" data-type="entity-link" >URLOptionsManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/VRManager.html" data-type="entity-link" >VRManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/XRCanvasPanel.html" data-type="entity-link" >XRCanvasPanel</a>
                            </li>
                            <li class="link">
                                <a href="classes/XRInfoPanel.html" data-type="entity-link" >XRInfoPanel</a>
                            </li>
                            <li class="link">
                                <a href="classes/XRManager.html" data-type="entity-link" >XRManager</a>
                            </li>
                            <li class="link">
                                <a href="classes/XRMenuPanel.html" data-type="entity-link" >XRMenuPanel</a>
                            </li>
                            <li class="link">
                                <a href="classes/XRToolbarPanel.html" data-type="entity-link" >XRToolbarPanel</a>
                            </li>
                            <li class="link">
                                <a href="classes/XRUIDomPointer.html" data-type="entity-link" >XRUIDomPointer</a>
                            </li>
                            <li class="link">
                                <a href="classes/XRUIManager.html" data-type="entity-link" >XRUIManager</a>
                            </li>
                        </ul>
                    </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#interfaces-links"' :
                            'data-bs-target="#xs-interfaces-links"' }>
                            <span class="icon ion-md-information-circle-outline"></span>
                            <span>Interfaces</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? ' id="interfaces-links"' : 'id="xs-interfaces-links"' }>
                            <li class="link">
                                <a href="interfaces/AgentBridgeHandle.html" data-type="entity-link" >AgentBridgeHandle</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AgentBridgeHost.html" data-type="entity-link" >AgentBridgeHost</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AgentBridgeOptions.html" data-type="entity-link" >AgentBridgeOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AgentPeer.html" data-type="entity-link" >AgentPeer</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AgentTransport.html" data-type="entity-link" >AgentTransport</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AliasIndex.html" data-type="entity-link" >AliasIndex</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/Ambiguous.html" data-type="entity-link" >Ambiguous</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AnimationPreset.html" data-type="entity-link" >AnimationPreset</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ATLASESDLoaderOptions.html" data-type="entity-link" >ATLASESDLoaderOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AutoloadOptions.html" data-type="entity-link" >AutoloadOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CameraSample.html" data-type="entity-link" >CameraSample</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/Command.html" data-type="entity-link" >Command</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CommandHost.html" data-type="entity-link" >CommandHost</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CommandLookup.html" data-type="entity-link" >CommandLookup</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CommandParamSchema.html" data-type="entity-link" >CommandParamSchema</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CommandProperty.html" data-type="entity-link" >CommandProperty</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CommandSuggestion.html" data-type="entity-link" >CommandSuggestion</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CutJSON.html" data-type="entity-link" >CutJSON</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CutStateJSON.html" data-type="entity-link" >CutStateJSON</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/DecodeSessionOptions.html" data-type="entity-link" >DecodeSessionOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/DerivableCommand.html" data-type="entity-link" >DerivableCommand</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/EnumSourceHost.html" data-type="entity-link" >EnumSourceHost</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ESDAuxClassDef.html" data-type="entity-link" >ESDAuxClassDef</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ESDResolvedCollection.html" data-type="entity-link" >ESDResolvedCollection</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/EtaPhiConfig.html" data-type="entity-link" >EtaPhiConfig</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/EventDataLoader.html" data-type="entity-link" >EventDataLoader</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/EventSummary.html" data-type="entity-link" >EventSummary</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FewShot.html" data-type="entity-link" >FewShot</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FoundCue.html" data-type="entity-link" >FoundCue</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FourMomentum.html" data-type="entity-link" >FourMomentum</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/HistogramConfig.html" data-type="entity-link" >HistogramConfig</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/HistogramHint.html" data-type="entity-link" >HistogramHint</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/Intent.html" data-type="entity-link" >Intent</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/JsonRpcRequest.html" data-type="entity-link" >JsonRpcRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/KinematicsColumn.html" data-type="entity-link" >KinematicsColumn</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/KinematicsConfig.html" data-type="entity-link" >KinematicsConfig</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/KnowledgeEntry.html" data-type="entity-link" >KnowledgeEntry</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/LiveNames.html" data-type="entity-link" >LiveNames</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/MasterclassConfig.html" data-type="entity-link" >MasterclassConfig</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/McpToolShape.html" data-type="entity-link" >McpToolShape</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/MessageSource.html" data-type="entity-link" >MessageSource</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ObjectTypeConfig.html" data-type="entity-link" >ObjectTypeConfig</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ParticleTagDef.html" data-type="entity-link" >ParticleTagDef</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PhoenixUI.html" data-type="entity-link" >PhoenixUI</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PHYSLITECollectionDef.html" data-type="entity-link" >PHYSLITECollectionDef</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PlayerHost.html" data-type="entity-link" >PlayerHost</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PointerState.html" data-type="entity-link" >PointerState</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PolarityCues.html" data-type="entity-link" >PolarityCues</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PostMessageTransportOptions.html" data-type="entity-link" >PostMessageTransportOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/RecorderHost.html" data-type="entity-link" >RecorderHost</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/RecorderStartOptions.html" data-type="entity-link" >RecorderStartOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/RemovedGeometry.html" data-type="entity-link" >RemovedGeometry</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/SelectedFacet.html" data-type="entity-link" >SelectedFacet</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/SessionEvent.html" data-type="entity-link" >SessionEvent</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/SessionManagerHost.html" data-type="entity-link" >SessionManagerHost</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/SessionSource.html" data-type="entity-link" >SessionSource</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/SessionV1.html" data-type="entity-link" >SessionV1</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/TaggedParticle.html" data-type="entity-link" >TaggedParticle</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ValidationResult.html" data-type="entity-link" >ValidationResult</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/VRScalePreset.html" data-type="entity-link" >VRScalePreset</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/Window.html" data-type="entity-link" >Window</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WindowLike.html" data-type="entity-link" >WindowLike</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/XRControllerState.html" data-type="entity-link" >XRControllerState</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/XRPanelRect.html" data-type="entity-link" >XRPanelRect</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/XRPanelRegion.html" data-type="entity-link" >XRPanelRegion</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/XRToolbarAction.html" data-type="entity-link" >XRToolbarAction</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/XRUIHit.html" data-type="entity-link" >XRUIHit</a>
                            </li>
                        </ul>
                    </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#miscellaneous-links"'
                            : 'data-bs-target="#xs-miscellaneous-links"' }>
                            <span class="icon ion-ios-cube"></span>
                            <span>Miscellaneous</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="miscellaneous-links"' : 'id="xs-miscellaneous-links"' }>
                            <li class="link">
                                <a href="miscellaneous/enumerations.html" data-type="entity-link">Enums</a>
                            </li>
                            <li class="link">
                                <a href="miscellaneous/functions.html" data-type="entity-link">Functions</a>
                            </li>
                            <li class="link">
                                <a href="miscellaneous/typealiases.html" data-type="entity-link">Type aliases</a>
                            </li>
                            <li class="link">
                                <a href="miscellaneous/variables.html" data-type="entity-link">Variables</a>
                            </li>
                        </ul>
                    </li>
                        <li class="chapter">
                            <a data-type="chapter-link" href="routes.html"><span class="icon ion-ios-git-branch"></span>Routes</a>
                        </li>
                    <li class="chapter">
                        <a data-type="chapter-link" href="coverage.html"><span class="icon ion-ios-stats"></span>Documentation coverage</a>
                    </li>
                    <li class="divider"></li>
                    <li class="copyright">
                        Documentation generated using <a href="https://compodoc.app/" target="_blank" rel="noopener noreferrer">
                            <img data-src="images/compodoc-vectorise.png" class="img-responsive" data-type="compodoc-logo">
                        </a>
                    </li>
            </ul>
        </nav>
        `);
        this.innerHTML = tp.strings;
    }
});