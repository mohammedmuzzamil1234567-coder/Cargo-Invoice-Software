import { Router, type IRouter } from "express";
import healthRouter from "./health";
import whatsappRouter from "./whatsapp";
import companySettingsRouter from "./companySettings";
import storageRouter from "./storage";
import businessRouter from "./business";

const router: IRouter = Router();

router.use(healthRouter);
router.use(whatsappRouter);
router.use(companySettingsRouter);
router.use(storageRouter);
router.use(businessRouter);

export default router;
