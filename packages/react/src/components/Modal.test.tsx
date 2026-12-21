import { describe } from 'vitest';
import { describeDialogContract } from '../test/dialogContract.js';
import { Modal } from './Modal.js';

describe('Modal', () => {
  describeDialogContract(Modal);
});
