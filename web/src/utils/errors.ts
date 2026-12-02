// Mensagem de um erro capturado em catch (cujo tipo é unknown). Os erros do cliente da API
// (ApiError), do upload e do fetch são todos Error; a mensagem exibida é a mesma de antes.
export function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : String(err)
}
