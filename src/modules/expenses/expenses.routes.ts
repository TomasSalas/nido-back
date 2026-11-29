import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { expensesController } from './expenses.controller.js';

export const expensesRouter = Router();

expensesRouter.use(authenticate);

expensesRouter.get('/', expensesController.list);
expensesRouter.get('/copy-preview', expensesController.copyPreview);
expensesRouter.post('/copy-previous', expensesController.copyPrevious);
expensesRouter.post('/', expensesController.create);
expensesRouter.patch('/:id', expensesController.update);
expensesRouter.delete('/:id', expensesController.remove);
