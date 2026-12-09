declare module 'composerize' {
  const composerize: (input: string, existingComposeConfig?: string, format?: string, indent?: number) => string;
  export default composerize;
}
