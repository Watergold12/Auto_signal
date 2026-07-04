import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginWithBroker } from "../services/apiClient";
import "./LoginPage.css";

function LoginPage() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [formData, setFormData] = useState({
    brokerClientId: "",
    password: "",
    yob: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    try {
      setIsSubmitting(true);
      await loginWithBroker(formData);
      navigate("/dashboard");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        {/* Left Section */}

        <div className="logo-section">
          <h1 className="brand-name">Trade Smart</h1>

          <p className="tagline">
            Trade Smarter. Invest Better.
          </p>

          <div className="footer">
            Secure Trading Platform
          </div>
        </div>

        {/* Right Section */}

        <div className="login-form-section">

          <h2 className="title">
            Connect to Trade Smart
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="input-group">
              <label>Broker Client ID</label>

              <input
                type="text"
                name="brokerClientId"
                placeholder="Enter broker client ID"
                value={formData.brokerClientId}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label>MPIN / Password</label>

              <div className="password-wrapper">

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />

                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            <div className="input-group">
              <label>TOTP / YOB</label>

              <input
                type="text"
                name="yob"
                placeholder="Enter TOTP or year of birth"
                value={formData.yob}
                onChange={handleChange}
                required
              />
            </div>

            {errorMessage ? (
              <p className="login-error">{errorMessage}</p>
            ) : null}

            <button
              type="submit"
              className="login-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Connecting..." : "Connect Broker"}
            </button>

            <div className="register">
              <span>Need an app account? </span>

              <Link
                to="/register"
                className="register-link"
              >
                Register
              </Link>
            </div>

          </form>

        </div>

      </div>
    </div>
  );
}

export default LoginPage;
