const React = require('react');

function labeledChildren(children, Text = 'Text') {
    return typeof children === 'function'
        ? children({
            label: (props) => React.createElement(Text, props),
            icon: (render) => render('currentColor'),
        })
        : children;
}

function labeledButtonMock(Surface, Text = 'Text') {
    return function LabeledButton({ children, ...props }) {
        return React.createElement(Surface, props, labeledChildren(children, Text));
    };
}

module.exports = { labeledButtonMock, labeledChildren };
