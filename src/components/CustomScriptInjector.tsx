import { useEffect } from 'react';
import { useSiteData } from '../context/SiteDataContext';

/**
 * Injects the admin-configured custom embed snippet (e.g. the Tectobox
 * chat widget <script> tag) at the end of <body>, only while the admin
 * toggle is ON. Script nodes are re-created so they actually execute
 * (scripts inserted via innerHTML never run). Turning the toggle off
 * (or clearing the snippet) removes everything this component added.
 */
export function CustomScriptInjector() {
  const { customScript } = useSiteData();
  const enabled = customScript?.enabled === true;
  const code = enabled ? (customScript?.code || '').trim() : '';

  useEffect(() => {
    if (!code) return;

    const container = document.createElement('div');
    container.id = 'tectonic-custom-script';
    container.setAttribute('data-custom-script', 'admin-embed');

    const template = document.createElement('template');
    template.innerHTML = code;

    const appendNode = (node: Node) => {
      if (node instanceof HTMLScriptElement) {
        const script = document.createElement('script');
        for (const attr of Array.from(node.attributes)) {
          script.setAttribute(attr.name, attr.value);
        }
        if (node.textContent) script.textContent = node.textContent;
        container.appendChild(script);
      } else {
        container.appendChild(node.cloneNode(true));
      }
    };

    template.content.childNodes.forEach(appendNode);
    document.body.appendChild(container);

    return () => {
      container.remove();
    };
  }, [code]);

  return null;
}
