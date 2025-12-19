import { Link } from 'react-router-dom';
import './ButtonLink.css'; // We'll style it next

function ButtonLink({ to, children }) {
  return (
    <Link to={to} className="button-link">
      {children}
    </Link>
  );
}

export default ButtonLink;
