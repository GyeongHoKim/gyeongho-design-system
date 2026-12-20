import { describe } from 'vitest';
import { describeDialogContract } from '../test/dialogContract.js';
import { Drawer } from './Drawer.js';

describe('Drawer', () => {
  describeDialogContract(Drawer);
});
