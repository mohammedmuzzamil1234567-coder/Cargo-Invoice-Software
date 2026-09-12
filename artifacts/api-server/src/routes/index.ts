import { Router, type IRouter } from "express";
import healthRouter from "./health";
import whatsappRouter from "./whatsapp";
import invoiceRouter from "./invoices";

const router: IRouter = Router();

router.use(healthRouter);
router.use(whatsappRouter);
router.use(invoiceRouter);

export default router;
