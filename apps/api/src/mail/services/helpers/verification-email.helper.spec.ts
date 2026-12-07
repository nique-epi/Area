import { buildVerificationEmail } from '@/mail/services/helpers/verification-email.helper.ts';

const URL_WITH_QUERY =
  'http://localhost:8080/api/auth/verify-email?token=abc&callbackURL=%2F';

describe('buildVerificationEmail', () => {
  it('puts the link unchanged in the text part', () => {
    expect(buildVerificationEmail(URL_WITH_QUERY).text).toContain(
      URL_WITH_QUERY,
    );
  });

  it('escapes the ampersand of the link in the html part', () => {
    expect(buildVerificationEmail(URL_WITH_QUERY).html).toContain(
      'href="http://localhost:8080/api/auth/verify-email?token=abc&amp;callbackURL=%2F"',
    );
  });

  it('keeps a quote of the link inside the href attribute', () => {
    const { html } = buildVerificationEmail('http://x.test/?a="><b>');
    expect(html).toContain('href="http://x.test/?a=&quot;&gt;&lt;b&gt;"');
  });
});
