import express from "express";
import { getSiteText, updateSiteText } from "../controllers/siteTextController.js";

// GET is public (the website reads it); PUT goes through the global write gate.
const siteTextRoute = express.Router();
siteTextRoute.get("/", getSiteText);
siteTextRoute.put("/", updateSiteText);

export default siteTextRoute;
