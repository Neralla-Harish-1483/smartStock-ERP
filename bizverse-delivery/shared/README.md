# Shared contracts

`openapi/delivery-v1.yaml` is a versioned endpoint index for the delivery API. FastAPI's `/openapi.json` and `/docs` are the canonical runtime contract because request and response models are generated from the Pydantic schemas. Avoid maintaining separate hand-written request/response shapes in each client; generate client types from the runtime OpenAPI document when connecting clients.
