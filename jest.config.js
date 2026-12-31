module.exports = {
  preset: 'ts-jest/presets/js-with-babel',
  setupFilesAfterEnv: ['<rootDir>/test/setup.js'],
  transform: {
    '^.+\\.svg$': 'jest-transformer-svg'
  },
  snapshotSerializers: ['enzyme-to-json/serializer'],
  moduleNameMapper: {
    '^.+\\.(css|less|scss)$': 'identity-obj-proxy',
    '^.+\\.svg$': '<rootDir>/test/utils/svgTransform.js'
  },
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!dist',
    '!coverage'
  ],
  transformIgnorePatterns: [
    '[/\\\\]node_modules[/\\\\](?!(react-markdown|vfile|vfile-message|markdown-table|unist-.*|unified|bail|is-plain-obj|trough|remark-.*|mdast-util-.*|escape-string-regexp|micromark.*|decode-named-character-reference|character-entities|property-information|hast-util-whitespace|space-separated-tokens|comma-separated-tokens|pretty-bytes|ccount|trim-lines|rehype-raw|hast-.*|hastscript|web-namespaces|zwitch|html-void-elements|sanitize-html|html-react-parser|html-dom-parser|react-property|htmlparser2|dom-serializer|domhandler|domutils|domelementtype|entities|css-what|css-select|boolbase|nth-check)).+\\.(js|jsx|mjs|cjs|ts|tsx)$'
  ]
};
