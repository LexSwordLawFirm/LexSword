import { useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
export function useRouter() {
  const navigate = useNavigate();
  return { push: (href) => navigate(href), replace: (href) => navigate(href, { replace: true }), back: () => navigate(-1), refresh: () => window.location.reload() };
}
export { useLocation, useParams, useSearchParams };
