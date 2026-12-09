import "./CSS/create-unit.css";
import { useNavigate } from "react-router-dom";
import LogoRestaurant from "../../components/LogoRestaurant/LogoRestaurant";
import { m, LazyMotion, domAnimation } from "framer-motion";

function CreateUnit() {
    const navigate = useNavigate();

    return (
        <main className="login-page create-unit-screen">

            <div className="form-format create-unit-form-format">
                <div className="create-unit-layout-center">
                    <h1>Cadastre seu <br/> restaurante aqui</h1>
                    <form className="create-unit-card">
                        <section className="create-unit-fields" aria-labelledby="restaurant-details-title">
                            <h2 id="restaurant-details-title">DADOS DO RESTAURANTE</h2>
                            <input type="text" name="businessName" placeholder="Razão Social" aria-label="Razão Social" autoComplete="organization" />
                            <input type="text" name="tradeName" placeholder="Nome Comercial" aria-label="Nome Comercial" autoComplete="organization" />
                            <input type="text" name="cnpj" placeholder="CNPJ" aria-label="CNPJ" inputMode="numeric" />
                            <input type="email" name="businessEmail" placeholder="Email" aria-label="Email do restaurante" autoComplete="email" />
                            <input type="tel" name="phone" placeholder="Telefone" aria-label="Telefone" autoComplete="tel" />
                            <input type="text" name="address" placeholder="Endereço" aria-label="Endereço" autoComplete="street-address" />
                        </section>

                        <section className="create-unit-fields" aria-labelledby="personal-details-title">
                            <h2 id="personal-details-title">DADOS PESSOAIS</h2>
                            <input type="text" name="name" placeholder="Nome" aria-label="Nome" autoComplete="name" />
                            <input type="email" name="email" placeholder="Email" aria-label="Email pessoal" autoComplete="email" />
                            <input type="password" name="password" placeholder="Senha" aria-label="Senha" autoComplete="new-password" />
                            <input type="password" name="confirmPassword" placeholder="Confirmar Senha" aria-label="Confirmar Senha" autoComplete="new-password" />
                            <button type="button">Salvar</button>
                            <button className="cancelar" type="button" onClick={()=>navigate(-1)}>Cancelar</button>
                        </section>
                    </form>
                </div>

                <div className="logo">
                    <LogoRestaurant />
                </div>
            </div>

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

export default CreateUnit;