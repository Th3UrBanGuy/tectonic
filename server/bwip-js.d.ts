declare module 'bwip-js' {
  interface BwipOptions {
    bcid: string;
    text: string;
    scale?: number;
    height?: number;
    includetext?: boolean;
    eclevel?: number;
    paddingwidth?: number;
    paddingheight?: number;
  }
  const bwipjs: {
    toBuffer(options: BwipOptions): Promise<Buffer>;
  };
  export default bwipjs;
}
