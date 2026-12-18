import { GET } from '../../api/rates'

export const onRequestGet = async (): Promise<Response> => {
  return GET()
}
