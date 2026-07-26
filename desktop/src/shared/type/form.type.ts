import type { BaseResponse } from "./response.type";
import type { BaseRequest } from "./request.type";

export interface FormState<TData = any, TRequestPayload = any> {
    request: BaseRequest<TRequestPayload>;
    response: BaseResponse<TData>;
}
