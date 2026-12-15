import axios from 'axios';

/** Message sent by the API, or the fallback when there is none (e.g. no connection). */
export const apiErrorMessage = (error: unknown, fallback: string): string => {
  const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
  return (Array.isArray(message) ? message.join(', ') : message) || fallback;
};
