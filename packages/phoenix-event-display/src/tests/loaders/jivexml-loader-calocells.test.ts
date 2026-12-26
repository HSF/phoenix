/**
 * @jest-environment jsdom
 */
import { JiveXMLLoader } from '../../loaders/jivexml-loader';

describe('JiveXMLLoader getCaloCells', () => {
  const getCells = () => {
    const xml = `<Event eventNumber="1" runNumber="1" lumiBlock="1" dateTime="2026-01-01">
      <LAr count="2">
        <eta>-0.5 0.5</eta>
        <phi>1.0 2.0</phi>
        <energy>3.5 0.25</energy>
        <id>3 4</id>
      </LAr>
      <HEC count="1">
        <eta>1.5</eta>
        <phi>0.5</phi>
        <energy>0.75</energy>
        <id>5</id>
      </HEC>
    </Event>`;

    const loader = new JiveXMLLoader();
    loader.process(xml);
    return loader.getEventData().CaloCells;
  };

  it('should convert cell energies from GeV to MeV', () => {
    const cells = getCells();

    expect(cells.LAr[0].energy).toBeCloseTo(3500);
    expect(cells.LAr[1].energy).toBeCloseTo(250);
    expect(cells.HEC[0].energy).toBeCloseTo(750);
  });
});
