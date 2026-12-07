import express from 'express';
import { requireCreator } from '../middlewere/creatorAuth.js';
import { requireAuth } from '../middlewere/auth.js';
import {
  register, login, me, updateProfile, changePassword, photoSignature,
  myFilms, presentFilm, updateFilm, withdrawFilm,
  adminListFilms, adminUpdateFilm, adminDeleteFilm, adminListCreators, adminUpdateCreator, adminResetCreatorPassword,
} from '../controllers/creatorController.js';
import {
  myProjects, presentProject, updateProject, withdrawProject,
  adminListProjects, adminUpdateProject, adminDeleteProject,
} from '../controllers/creatorProjectController.js';
import { getNotify, updateNotify, testNotify, summary } from '../controllers/notifyController.js';

// /api/creator - the filmmakers' own side. Skips the admin write gate in
// server.js and checks the creator's token instead.
export const creatorRoute = express.Router();
creatorRoute.post('/register', register);
creatorRoute.post('/login', login);
creatorRoute.get('/me', requireCreator, me);
creatorRoute.put('/me', requireCreator, updateProfile);
creatorRoute.post('/password', requireCreator, changePassword);
creatorRoute.post('/photo-signature', requireCreator, photoSignature);
creatorRoute.get('/films', requireCreator, myFilms);
creatorRoute.post('/films', requireCreator, presentFilm);
creatorRoute.put('/films/:id', requireCreator, updateFilm);
creatorRoute.delete('/films/:id', requireCreator, withdrawFilm);
creatorRoute.get('/projects', requireCreator, myProjects);
creatorRoute.post('/projects', requireCreator, presentProject);
creatorRoute.put('/projects/:id', requireCreator, updateProject);
creatorRoute.delete('/projects/:id', requireCreator, withdrawProject);

// /api/creatoradmin - the review screen in the admin panel. Admin sign-in on
// every route, reads included (names and emails).
export const creatorAdminRoute = express.Router();
creatorAdminRoute.use(requireAuth());
creatorAdminRoute.get('/films', adminListFilms);
creatorAdminRoute.patch('/films/:id', adminUpdateFilm);
creatorAdminRoute.delete('/films/:id', adminDeleteFilm);
creatorAdminRoute.get('/summary', summary);
creatorAdminRoute.get('/notify', getNotify);
creatorAdminRoute.put('/notify', updateNotify);
creatorAdminRoute.post('/notify/test', testNotify);
creatorAdminRoute.get('/projects', adminListProjects);
creatorAdminRoute.patch('/projects/:id', adminUpdateProject);
creatorAdminRoute.delete('/projects/:id', adminDeleteProject);
creatorAdminRoute.get('/creators', adminListCreators);
creatorAdminRoute.patch('/creators/:id', adminUpdateCreator);
creatorAdminRoute.post('/creators/:id/reset-password', adminResetCreatorPassword);
