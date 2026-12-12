const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
    path = require('node:path'),
    vm = require('node:vm'),
    ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');
const nodes = (node) =>
    React.isValidElement(node)
        ? [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
        : [];
const text = (node) =>
    typeof node === 'string' || typeof node === 'number'
        ? String(node)
        : React.isValidElement(node)
          ? node.type === 'Badge'
              ? node.props.label
              : React.Children.toArray(node.props.children).map(text).join('')
          : '';
const flush = () => new Promise((resolve) => setImmediate(resolve));
const image = {
    id: 'image-1',
    url: '/api/ticket-attachments/image-1',
    originalFilename: 'evidence.png',
    contentType: 'image/png',
    sizeBytes: 512,
};
const pdf = {
    id: 'pdf-1',
    url: '/api/ticket-attachments/pdf-1',
    originalFilename: 'report.pdf',
    contentType: 'application/pdf',
    sizeBytes: 2048,
};

function harness() {
    const states = new Map(),
        cache = new Map();
    let current, cursor;
    const h = {
        gets: [],
        deleted: [],
        saved: [],
        shared: [],
        errors: [],
        changed: [],
        deleteFailure: null,
        deleteWait: null,
        bytes: 'data:image/png;base64,AAAA',
    };
    const mocks = {
        react: {
            ...React,
            useState(initial) {
                const slots = states.get(current),
                    i = cursor++;
                if (!(i in slots))
                    slots[i] =
                        typeof initial === 'function' ? initial() : initial;
                return [
                    slots[i],
                    (next) => {
                        slots[i] =
                            typeof next === 'function' ? next(slots[i]) : next;
                    },
                ];
            },
        },
        'react-native': {
            ...Object.fromEntries(
                [
                    'View',
                    'Text',
                    'TouchableOpacity',
                    'ActivityIndicator',
                    'Modal',
                    'Image',
                    'StatusBar',
                ].map((name) => [name, name])
            ),
            Platform: { OS: 'android' },
        },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/components/ui/ActionButton': { __esModule: true, default: 'Action' },
        '@/components/forms/FormSheet': { __esModule: true, default: 'Sheet' },
        '@/components/ui/SemanticBadge': { __esModule: true, default: 'Badge' },
        '@/features/tickets/student-tickets.utils': {
            ticketTime: (value) => value,
            ticketLabel: (value) => value,
        },
        'react-native-safe-area-context': {
            useSafeAreaInsets: () => ({
                top: 24,
                bottom: 20,
                left: 0,
                right: 0,
            }),
        },
        axios: { isAxiosError: (error) => Boolean(error?.isAxiosError) },
        '@/services/api/axiosClient': {
            axiosClient: {
                get: async (url) => {
                    h.gets.push(url);
                    return { data: {} };
                },
                delete: async (url) => {
                    h.deleted.push(url);
                    if (h.deleteWait) await h.deleteWait;
                    if (h.deleteFailure) throw h.deleteFailure;
                },
            },
        },
        'expo-file-system/legacy': {
            cacheDirectory: '/mock-cache/',
            EncodingType: { Base64: 'base64' },
            writeAsStringAsync: async (...args) => h.saved.push(args),
        },
        'expo-sharing': {
            isAvailableAsync: async () => true,
            shareAsync: async (...args) => h.shared.push(args),
        },
        'sonner-native': {
            toast: { error: (message) => h.errors.push(message), success() {} },
        },
    };
    class Reader {
        readAsDataURL() {
            this.result = h.bytes;
            this.onload();
        }
    }
    h.load = (file) => {
        file = path.resolve(file);
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                esModuleInterop: true,
            },
        }).outputText;
        vm.runInNewContext(code, {
            module,
            exports: module.exports,
            FileReader: Reader,
            require(name) {
                if (name in mocks) return mocks[name];
                if (name === 'react/jsx-runtime') return require(name);
                const target = name.startsWith('@/')
                    ? path.resolve('src', name.slice(2))
                    : path.resolve(path.dirname(file), name);
                const resolved = ['.tsx', '.ts']
                    .map((ext) => target + ext)
                    .find(fs.existsSync);
                assert.ok(resolved, name);
                return h.load(resolved);
            },
        });
        return module.exports;
    };
    h.render = (fn, props = {}) => {
        current = fn;
        cursor = 0;
        if (!states.has(fn)) states.set(fn, []);
        return fn(props);
    };
    return h;
}

test('attachment row keeps original names and permission-aware open/delete controls', () => {
    const h = harness(),
        { AttachmentRow, attachmentSize } = h.load(
            'src/features/tickets/components/TicketAttachmentUi.tsx'
        );
    let opens = 0,
        deletes = 0;
    const props = {
        file: pdf,
        busy: false,
        canDelete: false,
        onOpen: () => opens++,
        onDelete: () => deletes++,
    };
    let tree = h.render(AttachmentRow, props);
    assert.ok(text(tree).includes(pdf.originalFilename));
    assert.ok(text(tree).includes('PDF'));
    assert.ok(
        !nodes(tree).some((n) =>
            n.props.accessibilityLabel?.startsWith('Delete')
        )
    );
    nodes(tree)
        .find((n) => n.props.accessibilityLabel?.startsWith('View'))
        .props.onPress();
    assert.equal(opens, 1);
    tree = h.render(AttachmentRow, { ...props, canDelete: true });
    nodes(tree)
        .find((n) => n.props.accessibilityLabel?.startsWith('Delete'))
        .props.onPress();
    assert.equal(deletes, 1);
    tree = h.render(AttachmentRow, { ...props, busy: true, canDelete: true });
    assert.ok(
        nodes(tree)
            .filter((n) => n.type === 'TouchableOpacity')
            .every((n) => n.props.disabled)
    );
    assert.equal(attachmentSize(512), '512 B');
    assert.equal(attachmentSize(NaN), 'Size unavailable');
});

test('image viewer has native close/download actions and a recoverable image-error state', () => {
    const h = harness(),
        { AttachmentViewer } = h.load(
            'src/features/tickets/components/TicketAttachmentUi.tsx'
        );
    let closes = 0,
        downloads = 0,
        errors = 0;
    const props = {
        file: image,
        uri: 'data:image/png;base64,AAAA',
        busy: false,
        onClose: () => closes++,
        onDownload: () => downloads++,
        onImageError: () => errors++,
    };
    let tree = h.render(AttachmentViewer, props);
    assert.equal(tree.type, 'Modal');
    tree.props.onRequestClose();
    assert.equal(closes, 1);
    nodes(tree)
        .find((n) => n.props.accessibilityLabel?.startsWith('Download'))
        .props.onPress();
    assert.equal(downloads, 1);
    nodes(tree)
        .find((n) => n.type === 'Image')
        .props.onError();
    tree = h.render(AttachmentViewer, props);
    assert.equal(errors, 1);
    assert.ok(text(tree).includes('Image preview unavailable'));
    nodes(tree)
        .find((n) => n.props.label === 'Open / download')
        .props.onPress();
    assert.equal(downloads, 2);
    nodes(tree)
        .find((n) => n.props.label === 'Retry image preview')
        .props.onPress();
    tree = h.render(AttachmentViewer, props);
    assert.ok(nodes(tree).some((n) => n.type === 'Image'));
    tree = h.render(AttachmentViewer, { ...props, busy: true });
    assert.equal(
        nodes(tree).find((n) =>
            n.props.accessibilityLabel?.startsWith('Download')
        ).props.disabled,
        true
    );
});

test('PDF uses a document preview instead of a broken image and keeps the real open/download action', () => {
    const h = harness(),
        { AttachmentViewer } = h.load(
            'src/features/tickets/components/TicketAttachmentUi.tsx'
        );
    let downloads = 0;
    const tree = h.render(AttachmentViewer, {
        file: pdf,
        uri: 'data:application/pdf;base64,AAAA',
        busy: false,
        onClose() {},
        onDownload: () => downloads++,
        onImageError() {},
    });
    assert.ok(!nodes(tree).some((n) => n.type === 'Image'));
    assert.ok(text(tree).includes('PDF document'));
    nodes(tree)
        .find((n) => n.props.label === 'Open / download')
        .props.onPress();
    assert.equal(downloads, 1);
});

test('compact file previews retain authenticated URL validation and native download/share flow', async () => {
    const h = harness(),
        Files = h.load('src/features/tickets/components/TicketFiles.tsx').default;
    const props = {
        files: [pdf],
        presentation: 'compact',
        onChanged: (id) => h.changed.push(id),
    };
    let tree = h.render(Files, props);
    nodes(tree)
        .find((n) => n.type?.name === 'AttachmentRow')
        .props.onOpen();
    await flush();
    tree = h.render(Files, props);
    let viewer = nodes(tree).find((n) => n.type?.name === 'AttachmentViewer');
    assert.equal(viewer.props.file.id, pdf.id);
    assert.deepEqual(h.gets, [pdf.url]);
    viewer.props.onDownload();
    await flush();
    assert.deepEqual(h.gets, [pdf.url, pdf.url]);
    assert.equal(h.saved.length, 1);
    assert.equal(h.shared.length, 1);
    viewer.props.onClose();
    tree = h.render(Files, props);
    assert.ok(!nodes(tree).some((n) => n.type?.name === 'AttachmentViewer'));
    const invalid = { ...pdf, url: 'https://untrusted.example/file' };
    tree = h.render(Files, { ...props, files: [invalid] });
    nodes(tree)
        .find((n) => n.type?.name === 'AttachmentRow')
        .props.onOpen();
    await flush();
    assert.equal(h.gets.length, 2);
    assert.ok(h.errors.includes('File URL is unavailable'));
});

test('delete dialog respects pending close, current permissions, server evidence protection and refresh', async () => {
    const h = harness(),
        Files = h.load('src/features/tickets/components/TicketFiles.tsx').default;
    const props = {
        files: [pdf],
        presentation: 'compact',
        onChanged: (id) => h.changed.push(id),
    };
    let tree = h.render(Files, props);
    nodes(tree)
        .find((n) => n.type?.name === 'AttachmentRow')
        .props.onDelete();
    tree = h.render(Files, props);
    let release;
    h.deleteWait = new Promise((resolve) => {
        release = resolve;
    });
    nodes(tree)
        .find((n) => n.type?.name === 'AttachmentDeleteDialog')
        .props.onConfirm();
    tree = h.render(Files, props);
    let dialog = nodes(tree).find(
        (n) => n.type?.name === 'AttachmentDeleteDialog'
    );
    assert.equal(dialog.props.busy, true);
    dialog.props.onCancel();
    assert.ok(
        nodes(h.render(Files, props)).some(
            (n) => n.type?.name === 'AttachmentDeleteDialog'
        )
    );
    release();
    await flush();
    assert.deepEqual(h.deleted, ['/api/ticket-attachments/pdf-1']);
    assert.deepEqual(h.changed, ['pdf-1']);
    h.deleteWait = null;
    h.deleteFailure = { isAxiosError: true, response: { status: 409 } };
    tree = h.render(Files, props);
    nodes(tree)
        .find((n) => n.type?.name === 'AttachmentRow')
        .props.onDelete();
    tree = h.render(Files, props);
    nodes(tree)
        .find((n) => n.type?.name === 'AttachmentDeleteDialog')
        .props.onConfirm();
    await flush();
    assert.ok(
        h.errors.some((message) =>
            message.includes('locked as ticket evidence')
        )
    );
    assert.equal(h.changed.at(-1), undefined);
    tree = h.render(Files, { ...props, canDelete: () => false });
    const row = nodes(tree).find((n) => n.type?.name === 'AttachmentRow');
    assert.equal(row.props.canDelete, false);
    row.props.onDelete();
    tree = h.render(Files, { ...props, canDelete: () => false });
    nodes(tree)
        .find((n) => n.type?.name === 'AttachmentDeleteDialog')
        .props.onConfirm();
    await flush();
    assert.equal(
        h.deleted.length,
        2,
        'permission guard must stop a third deletion'
    );
});

test('history items preserve actors, transitions, notes, reopening status and review metadata', () => {
    const h = harness(),
        { HistoryEventItem, ReopenReviewItem } = h.load(
            'src/features/tickets/components/TicketHistoryItems.tsx'
        );
    const entry = {
        id: 'event',
        sequence: 1,
        type: 'ASSIGNED',
        actorName: 'Nguyễn Văn An',
        occurredAt: '2026-11-28',
        fromStatus: 'OPEN',
        toStatus: 'IN_PROGRESS',
        note: 'The complete event note.',
        visibility: 'INTERNAL',
    };
    const event = h.render(HistoryEventItem, { entry });
    for (const value of [
        entry.actorName,
        entry.occurredAt,
        entry.fromStatus,
        entry.toStatus,
        entry.note,
        'Internal',
    ])
        assert.ok(text(event).includes(value), value);
    const request = {
        id: 'request',
        status: 'REJECTED',
        requesterName: 'Resident A',
        requestedAt: '2026-11-27',
        reason: 'Original reopening reason.',
        decisionReason: 'Review explanation.',
        reviewerName: 'Staff B',
        reviewedAt: '2026-11-28',
    };
    const review = h.render(ReopenReviewItem, { request });
    for (const value of [
        request.reason,
        request.decisionReason,
        request.reviewerName,
        request.reviewedAt,
        request.requesterName,
        'REJECTED',
    ])
        assert.ok(text(review).includes(value), value);
});
