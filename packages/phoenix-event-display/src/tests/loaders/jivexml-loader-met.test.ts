/**
 * @jest-environment jsdom
 */
import { Line } from 'three';
import { JiveXMLLoader } from '../../loaders/jivexml-loader';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';

describe('JiveXMLLoader missing energy', () => {
  const getMET = () => {
    const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
      <ETMis count="1" storeGateKey="MET_Reference_AntiKt4EMTopo_xAOD">
        <et>588.594</et>
        <etx>-25.0571</etx>
        <ety>-34.447</ety>
      </ETMis>
    </Event>`;

    const loader = new JiveXMLLoader();
    loader.process(xml);
    return loader.getEventData().MissingEnergy[
      'MET_Reference_AntiKt4EMTopo_xAOD'
    ][0];
  };

  it('should give the components in MeV', () => {
    const met = getMET();

    expect(met.etx).toBeCloseTo(-25057.1, 1);
    expect(met.ety).toBeCloseTo(-34447, 1);
  });

  it('should keep the drawn line the length it had in GeV', () => {
    const met = getMET();
    const object = PhoenixObjects.getMissingEnergy(met) as Line;
    const position = object.geometry.getAttribute('position');

    // JiveXML writes -25.0571 and -34.447 in GeV, which were drawn as
    // millimetres, so the line is still 42.6 mm long.
    expect(position.getX(1)).toBeCloseTo(-25.0571, 4);
    expect(position.getY(1)).toBeCloseTo(-34.447, 4);
    expect(Math.hypot(position.getX(1), position.getY(1))).toBeCloseTo(42.6, 1);
  });

  it('should leave a collection without a scale unchanged', () => {
    const object = PhoenixObjects.getMissingEnergy({
      etx: 500,
      ety: -200,
    }) as Line;
    const position = object.geometry.getAttribute('position');

    expect(position.getX(1)).toBeCloseTo(500);
    expect(position.getY(1)).toBeCloseTo(-200);
  });
});
