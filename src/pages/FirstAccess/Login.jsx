import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import LogoRestaurant from "../../components/LogoRestaurant/LogoRestaurant";
import { login } from "../../services/auth";
import { m, LazyMotion, domAnimation } from "framer-motion";
import { Eye, EyeOff } from 'lucide-react';
import "./CSS/login.css";
import LoadingMessage from "../../components/LoadingMessage";

function Login() { 
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [type, setType] = useState('password');
    const [selectedAccess, setSelectedAccess] = useState('Acesso'); 
    const accessGroupRef = useRef(null);
    const accessButtonRef = useRef(null);
    const registerButtonRef = useRef(null);
    const [sliderStyle, setSliderStyle] = useState(null);
    const navigate = useNavigate();

    useLayoutEffect(() => {
        const group = accessGroupRef.current;
        const activeButton = selectedAccess === 'Acesso'
            ? accessButtonRef.current
            : registerButtonRef.current;

        if (!group || !activeButton) return undefined;

        const updateSlider = () => {
            setSliderStyle({
                width: activeButton.offsetWidth,
                transform: `translateX(${activeButton.offsetLeft}px)`,
            });
        };

        updateSlider();
        const resizeObserver = new ResizeObserver(updateSlider);
        resizeObserver.observe(group);
        resizeObserver.observe(accessButtonRef.current);
        resizeObserver.observe(registerButtonRef.current);

        return () => resizeObserver.disconnect();
    }, [selectedAccess]);

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleToggle = () => {
        setType((prev) => (prev === 'password' ? 'text' : 'password'));
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const credentials = new FormData(e.currentTarget);
            const result = await login({
                email: String(credentials.get("email") ?? ""),
                password: String(credentials.get("password") ?? ""),
            });

            localStorage.setItem("accessToken", result.accessToken);
            localStorage.setItem("account", JSON.stringify(result.account));

            navigate("/home");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    function redirect(url){
        navigate(url);
    }

    return (
        <main className="login-page login-screen">
            <section className="form-format">

                <div id='formulario' className={selectedAccess === 'Cadastrar Empresa' ? 'plans-open' : ''}>
                    <h1> Bem vindo(a) <br />de volta</h1>
                    <div className="group-access-change" ref={accessGroupRef}>
                        <div className="slider" style={sliderStyle || undefined} aria-hidden="true" />
                        <button
                            ref={accessButtonRef}
                            type="button"
                            className={`change-access ${selectedAccess === 'Acesso' ? 'active' : ''}`}
                            onClick={() => setSelectedAccess('Acesso')}
                        >
                            Acesso
                        </button>

                        <button
                            ref={registerButtonRef}
                            type="button"
                            className={`change-access ${selectedAccess === 'Cadastrar Empresa' ? 'active' : ''}`}
                            onClick={() => setSelectedAccess('Cadastrar Empresa')}
                        >
                            <span className="desktop-label">Cadastrar Empresa</span>
                            <span className="mobile-label">Cadastro</span>
                        </button>
                    </div>
                    {selectedAccess === 'Acesso' ? (<form onSubmit={handleSubmit}>
                        <input
                            type="email"
                            name="email"
                            id="email"
                            placeholder="E-mail"
                            autoComplete="username"
                            value={form.email}
                            onChange={handleChange}
                            required
                        /><div id="senha">
                            <input
                                type={type}
                                name="password"
                                id="password"
                                placeholder="Senha"
                                autoComplete="current-password"
                                value={form.password}
                                onChange={handleChange}
                                required
                            />
                            <span className="toggle-icon" onClick={handleToggle}>
                                {type === 'password' ? <EyeOff size={18} /> : <Eye size={18} />}
                            </span>
                        </div>


                        {error && (
                            <p>{error}</p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="access-account"
                        >
                            {loading ? <LoadingMessage>Entrando...</LoadingMessage> : "Entrar"}
                        </button>


                        <button type="button" className="forgot-my-password" onClick={()=>redirect('/recovery')} >Esqueci minha senha</button>
                    </form>) : (
                        <div className="plans-section">
                            <h3 className="plans-description">Escolha abaixo o plano que mais combina com você!</h3>

                            <div className="plans-grid">
                                <article className="plan-card">
                                    <h2>Mensal</h2>
                                    <div className="plan-divider" />
                                    <p className="plan-price"><span>R$</span> 280</p>
                                    <p className="plan-frequency">POR MÊS</p>
                                    <div className="plan-divider" />
                                    <button type="button" className="plan-action" onClick={()=>redirect("/create-unit")}>ASSINAR</button>
                                    <p className="plan-renewal">Este plano é renovado automaticamente a cada mês</p>
                                </article>

                                <article className="plan-card">
                                    <h2>Anual</h2>
                                    <div className="plan-divider" />
                                    <p className="plan-price"><span>R$</span> 3000</p>
                                    <p className="plan-frequency">POR ANO</p>
                                    <div className="plan-divider" />
                                    <button type="button" className="plan-action" onClick={()=>redirect("/create-unit")}>ASSINAR</button>
                                    <p className="plan-renewal">Esse plano é renovado automaticamente a cada 12 meses</p>
                                </article>
                            </div>
                        </div>
                    )}
                </div>

                <div className="logo">
                    <LogoRestaurant />
                </div>

            </section>




            <div className="waves" aria-hidden="true">
                <LazyMotion features={domAnimation} strict>
                    { }
                    <m.div
                        className="wave-track wave-back"
                        animate={{
                            x: ['0%', '-50%'],
                            y: [0, -12, 0],
                        }}
                        transition={{
                            x: {
                                repeat: Infinity,
                                repeatType: 'loop',
                                duration: 20,
                                ease: 'linear',
                            },
                            y: {
                                repeat: Infinity,
                                repeatType: 'mirror',
                                duration: 7,
                                ease: 'easeInOut',
                            },
                        }}
                    >
                        <svg
                            viewBox="0 0 2880 400"
                            fill="none"
                            preserveAspectRatio="none"
                            className="wave-svg"
                        >
                            <path
                                d="M 0 100
                                Q 360 20, 720 100
                                T 1440 100
                                Q 1800 20, 2160 100
                                T 2880 100
                                L 2880 400
                                L 0 400 Z"
                                fill="#221E52"
                                fillOpacity="0.45"
                            />
                        </svg>
                    </m.div>
                    { }
                    <m.div
                        className="wave-track wave-front"
                        animate={{
                            x: ['-50%', '0%'],
                            y: [0, 10, 0],
                        }}
                        transition={{
                            x: {
                                repeat: Infinity,
                                repeatType: 'loop',
                                duration: 13,
                                ease: 'linear',
                            },
                            y: {
                                repeat: Infinity,
                                repeatType: 'mirror',
                                duration: 5,
                                ease: 'easeInOut',
                            },
                        }}
                    >
                        <svg
                            viewBox="0 0 2880 400"
                            fill="none"
                            preserveAspectRatio="none"
                            className="wave-svg"
                        >
                            <path
                                d="M 0 80
                                Q 360 150, 720 80
                                T 1440 80
                                Q 1800 150, 2160 80
                                T 2880 80
                                L 2880 400
                                L 0 400 Z"
                                fill="#15133C"
                            />
                        </svg>
                    </m.div>
                    { }
                    <div className="wave-bottom-fill" />
                </LazyMotion>
            </div>
        </main>
    );
}

export default Login;