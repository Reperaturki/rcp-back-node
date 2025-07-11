import { Router, Request, Response } from "express";

const router = Router();

router.get(
  "/",
  /*
    #swagger.tags = ['Health']
    #swagger.summary = 'Test API connection'
    #swagger.description = 'If API is up and running returns 200OK'
    #swagger.responses[200] = {
      description: 'OK response',
    }
    */
  (req: Request, res: Response) => {
    res.sendStatus(200);
  }
);

export default router;
