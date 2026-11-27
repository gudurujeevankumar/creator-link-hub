import { Youtube, Instagram, Github, Linkedin, Globe, Mail } from 'lucide-react';
import { SOCIAL_LINKS } from '../../config/socialLinks.js';

export default function SocialLinks({ links = SOCIAL_LINKS }) {
  const items = [
    { key: 'youtube', label: 'YouTube', href: links.youtube, Icon: Youtube },
    { key: 'instagram', label: 'Instagram', href: links.instagram, Icon: Instagram },
    { key: 'github', label: 'GitHub', href: links.github, Icon: Github },
    { key: 'linkedin', label: 'LinkedIn', href: links.linkedin, Icon: Linkedin },
    { key: 'portfolio', label: 'Portfolio', href: links.portfolio, Icon: Globe },
    {
      key: 'email',
      label: 'Email',
      href: links.email ? `mailto:${links.email}` : '',
      Icon: Mail,
    },
  ].filter((item) => Boolean(item.href));

  return (
    <div className="social-links" role="list" aria-label="Social media profiles">
      {items.map(({ key, label, href, Icon }) => {
        const isMail = key === 'email';
        return (
          <a
            key={key}
            href={href}
            target={isMail ? undefined : '_blank'}
            rel={isMail ? undefined : 'noopener noreferrer'}
            className="social-link-btn"
            aria-label={label}
            title={label}
            role="listitem"
          >
            <Icon size={19} aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}
