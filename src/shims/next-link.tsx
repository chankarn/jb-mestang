import type { AnchorHTMLAttributes, Ref } from 'react';
import { Link as RouterLink } from 'react-router';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string;
  replace?: boolean;
  ref?: Ref<HTMLAnchorElement>;
};

/** แทน next/link ให้คอมโพเนนต์ของ kit ทำงานบน React Router */
export default function Link({ href, ...rest }: Props) {
  return <RouterLink to={href} {...rest} />;
}
