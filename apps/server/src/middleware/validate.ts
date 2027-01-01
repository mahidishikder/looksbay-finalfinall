import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

export interface ValidatedRequest<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown,
> extends Request {
  validatedBody: TBody;
  validatedQuery: TQuery;
  validatedParams: TParams;
}

export function validate<TBody = unknown, TQuery = unknown, TParams = unknown>(schemas: {
  body?: ZodType<TBody>;
  query?: ZodType<TQuery>;
  params?: ZodType<TParams>;
}) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const typedReq = req as ValidatedRequest<TBody, TQuery, TParams>;

    if (schemas.params) {
      typedReq.validatedParams = schemas.params.parse(req.params);
    }
    if (schemas.query) {
      typedReq.validatedQuery = schemas.query.parse(req.query);
    }
    if (schemas.body) {
      typedReq.validatedBody = schemas.body.parse(req.body);
    }

    next();
  };
}
