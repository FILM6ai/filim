import express from 'express';
import { getLegal, updateLegal, resetLegal } from '../controllers/legalController.js';

const legalRoute = express.Router();
legalRoute.get('/:key', getLegal);
legalRoute.put('/:key', updateLegal);
legalRoute.delete('/:key', resetLegal);

export default legalRoute;
