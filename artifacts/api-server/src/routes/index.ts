import { Router, type IRouter } from "express";
import authRouter from "./auth";
import healthRouter from "./health";
import whatsappRouter from "./whatsapp";
import invoiceRouter from "./invoices";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(whatsappRouter);
router.use(invoiceRouter);

export default router;
