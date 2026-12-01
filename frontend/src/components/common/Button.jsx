import PropTypes from 'prop-types';

function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  onClick,
}) {
  return (
    <button
      className={`btn btn-${variant}`}
      type={type}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

Button.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(['primary', 'secondary', 'danger']),
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  disabled: PropTypes.bool,
  onClick: PropTypes.func,
};

export default Button;
