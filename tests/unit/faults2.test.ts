import { FAULTS } from '../../src/fault-engine/feeder.ts';
import { faultSuite } from './faults.shared.ts';

faultSuite(FAULTS.filter((_, i) => i % 3 === 1));
