import { Router, Request, Response } from "express";

const router = Router();

router.get(
  "/",
  /*
    #swagger.tags = ['Health']
    #swagger.summary = 'Check API health'
    #swagger.description = 'Returns HTTP 200 when the API is up and running.'
    #swagger.path = '/health'
    #swagger.responses[200] = {
      description: 'API is healthy'
    }
    */
  (req: Request, res: Response) => {
    res.sendStatus(200);
  }
);

export default router;
