import express from 'express';
import { createFormPost, createFormGet, deleteFormById, deleteMultipleForms, unreadFormCount, markFormsRead } from '../controllers/formController.js';
import { requireAuth } from '../middlewere/auth.js';

const formRoute = express.Router();

formRoute.get('/getform', createFormGet);
// Admin only (names/emails behind them): signed-in check on both.
formRoute.get('/unreadcount', requireAuth(), unreadFormCount);
formRoute.patch('/read', requireAuth(), markFormsRead);
formRoute.post('/formRoute', createFormPost);
formRoute.delete('/deleteform/:id', deleteFormById); 
formRoute.delete('/deleteforms', deleteMultipleForms);

export default formRoute;
