export type CustomButtonActionType =
  | 'external_url'
  | 'file_download'
  | 'scroll_section'
  | 'navigate_page'
  | 'inspect_project'
  | 'copy_text'
  | 'mailto';

export interface CustomButtonSpec {
  id: string;
  label: string;
  actionType: CustomButtonActionType;
  target: string;
  fileName?: string;
  variant?: 'primary' | 'secondary';
}
