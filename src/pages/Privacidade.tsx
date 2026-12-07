import { lazy, Suspense } from 'react'
import { useStationSettings } from '../lib/settings-context'
import { formatBrPhoneInput } from '../shared/phone'

const PrivacyRequestForm = lazy(() => import('../components/PrivacyRequestForm'))

/** Data desta versão do texto. Mudou o conteúdo? Atualize a data. */
const UPDATED_AT = '07/12/2026'
/** Troque para true depois da revisão por advogado ou contador (Fase 5 do PLANO.md). */
const LEGAL_REVIEWED = false

export default function Privacidade() {
  const s = useStationSettings()
  const whatsapp = s.whatsappNumber ? formatBrPhoneInput(s.whatsappNumber) : null

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      {!LEGAL_REVIEWED && (
        <p className="rounded-lg bg-brand-yellow-300 px-4 py-3 text-sm font-semibold text-brand-green-900">
          Texto em revisão jurídica.
        </p>
      )}

      <h1 className="mt-6 font-display text-3xl uppercase text-brand-green-800">Política de privacidade</h1>
      <p className="mt-2 text-sm text-neutral-500">Última atualização: {UPDATED_AT}</p>

      <div className="mt-6 space-y-7 leading-relaxed text-neutral-800 [&_h2]:font-display [&_h2]:text-lg [&_h2]:uppercase [&_h2]:text-brand-green-800 [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        <section>
          <h2>1. Quem é o responsável</h2>
          <p>
            O Auto {s.stationName} ({s.legalName}, CNPJ {s.cnpj}), {s.addressText}, é o controlador dos dados tratados
            neste site, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).
          </p>
          <p>
            Contato para assuntos de dados pessoais:{' '}
            {s.privacyEmail || whatsapp ? (
              <>
                {s.privacyEmail && (
                  <a className="font-semibold underline" href={`mailto:${s.privacyEmail}`}>
                    {s.privacyEmail}
                  </a>
                )}
                {s.privacyEmail && whatsapp && ' ou '}
                {whatsapp && <span className="font-semibold">WhatsApp {whatsapp}</span>}
                , ou pelo formulário no fim desta página.
              </>
            ) : (
              'pelo formulário no fim desta página.'
            )}
          </p>
        </section>

        <section>
          <h2>2. Quais dados tratamos</h2>
          <ul>
            <li>
              <strong>Na avaliação do atendimento:</strong> nome, celular, frentista escolhido, nota, comentário e data.
            </li>
            <li>
              <strong>Se você aceitar receber novidades:</strong> a data do aceite e a versão exata do texto aceito.
            </li>
            <li>
              <strong>Para evitar abuso:</strong> um código derivado do endereço IP (o IP em si não é guardado) e a
              verificação anti-robô da Cloudflare (Turnstile).
            </li>
            <li>
              <strong>Em pedidos sobre seus dados:</strong> nome, celular, tipo de pedido e mensagem.
            </li>
          </ul>
          <p>Não pedimos CPF, endereço, data de nascimento nem dados de pagamento.</p>
        </section>

        <section>
          <h2>3. Para que usamos e com qual base legal</h2>
          <ul>
            <li>
              <strong>Melhorar o atendimento</strong> com as avaliações dos frentistas — legítimo interesse (art. 7º, IX).
              As avaliações são lidas só pela administração do posto e nunca aparecem no site.
            </li>
            <li>
              <strong>Mostrar stories com produtos e estoque no WhatsApp</strong> — consentimento (art. 7º, I). É
              opcional: a avaliação vale com ou sem o aceite, e você pode sair a qualquer momento.
            </li>
            <li>
              <strong>Proteger o formulário contra robôs e envios em massa</strong> — legítimo interesse (art. 7º, IX).
            </li>
            <li>
              <strong>Atender seus pedidos sobre dados</strong> — cumprimento de obrigação legal (art. 7º, II).
            </li>
          </ul>
        </section>

        <section>
          <h2>4. Com quem compartilhamos</h2>
          <p>Não vendemos nem cedemos seus dados. Usamos fornecedores que tratam os dados em nosso nome:</p>
          <ul>
            <li>Supabase — banco de dados, com servidores em São Paulo;</li>
            <li>Netlify — hospedagem do site e processamento dos formulários;</li>
            <li>Cloudflare — verificação anti-robô (Turnstile).</li>
          </ul>
          <p>
            Parte desse processamento pode ocorrer fora do Brasil, com as garantias contratuais previstas no art. 33 da
            LGPD. Se você aceitar receber novidades, seu número é salvo no WhatsApp Business do posto, e o uso do
            WhatsApp segue também os termos da Meta.
          </p>
        </section>

        <section>
          <h2>5. Por quanto tempo guardamos</h2>
          <ul>
            <li>Contato na lista do WhatsApp: até você sair da lista ou pedir a exclusão.</li>
            <li>Avaliações: até 24 meses, para comparar o atendimento ao longo do tempo.</li>
            <li>Registro de pedidos sobre dados: pelo tempo necessário para comprovar que o pedido foi atendido.</li>
          </ul>
        </section>

        <section>
          <h2>6. Seus direitos</h2>
          <p>
            Você pode pedir, a qualquer momento e sem custo: confirmação de que tratamos seus dados, acesso, correção,
            exclusão, portabilidade, informação sobre com quem compartilhamos e a revogação do consentimento (art. 18).
            Para sair da lista do WhatsApp, basta responder <strong>SAIR</strong> no WhatsApp do posto ou usar o formulário
            abaixo. Respondemos em até 15 dias. Se não ficar satisfeito, você pode reclamar à Autoridade Nacional de
            Proteção de Dados (ANPD).
          </p>
        </section>

        <section>
          <h2>7. Menores de idade</h2>
          <p>A lista do WhatsApp é só para maiores de 18 anos, como declarado no texto de aceite.</p>
        </section>

        <section>
          <h2>8. Segurança e cookies</h2>
          <p>
            O site usa conexão segura (HTTPS), o acesso ao painel exige senha e verificação em duas etapas, e cada
            pessoa da administração só vê o necessário. O site não usa cookies de publicidade nem ferramentas de
            rastreamento. A verificação anti-robô da Cloudflare lê dados técnicos do navegador apenas para confirmar que
            o envio é feito por uma pessoa.
          </p>
        </section>

        <section>
          <h2>9. Mudanças nesta política</h2>
          <p>Quando esta política mudar, a data no topo da página será atualizada.</p>
        </section>

        <section id="pedido" className="rounded-2xl border border-neutral-200 p-5">
          <h2>Fazer um pedido sobre seus dados</h2>
          <div className="mt-4">
            <Suspense fallback={<p className="text-neutral-500">Carregando…</p>}>
              <PrivacyRequestForm />
            </Suspense>
          </div>
        </section>
      </div>
    </main>
  )
}
