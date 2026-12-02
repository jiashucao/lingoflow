// Phase 2 does not inject code into web pages.
export default defineContentScript({ matches: [], registration: 'runtime', main() {} });
