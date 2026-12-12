module.exports = function loadQueryKeyModule(name) {
    if (name === '@/providers/queryScope') {
        return require('../../src/providers/queryScope.ts');
    }
    const match = name.match(/^@\/features\/([a-z-]+)\/\1\.keys$/);
    if (match) {
        const feature = match[1];
        return require(`../../src/features/${feature}/${feature}.keys.ts`);
    }
};
