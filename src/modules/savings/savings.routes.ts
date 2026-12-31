import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { savingsController } from './savings.controller.js';

export const savingsRouter = Router();

savingsRouter.use(authenticate);

savingsRouter.get('/', savingsController.overview);
savingsRouter.post('/', savingsController.create);
savingsRouter.delete('/:id', savingsController.remove);
