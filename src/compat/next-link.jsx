import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
export default function NextLink({ href = '/', children, ...props }) {
  const external = typeof href === 'string' && /^(https?:|mailto:|tel:|#)/i.test(href);
  if (external) return <a href={href} {...props}>{children}</a>;
  return <RouterLink to={href} {...props}>{children}</RouterLink>;
}
