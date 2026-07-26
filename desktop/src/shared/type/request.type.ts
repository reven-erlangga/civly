export interface BaseRequest<TPayload = any, TMetadata = Record<string, any>> {
    payload?: TPayload;
    metadata?: TMetadata;
}
