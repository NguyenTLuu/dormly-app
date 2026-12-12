module.exports = function loadApiBoundaryModule(name, load) {
    if (name === '@/services/api/apiResult') {
        return require('../../src/services/api/apiResult.ts');
    }
    if (name === '@/services/api/apiError') {
        return require('../../src/services/api/apiError.ts');
    }
    if (load && /^@\/features\/[a-z-]+\/[a-z-]+\.api$/.test(name)) {
        return load(`src/${name.slice(2)}.ts`);
    }
};
