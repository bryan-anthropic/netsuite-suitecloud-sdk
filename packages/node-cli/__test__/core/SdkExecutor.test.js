const SdkExecutor = require('../../src/SdkExecutor');

jest.mock('child_process', () => ({
	spawn: jest.fn().mockReturnValue({
		stderr: { on: jest.fn() },
		stdout: { on: jest.fn() },
		on: jest.fn(),
	}),
}));

const { spawn } = require('child_process');

describe('SdkExecutor command assembly', () => {
	let sdkExecutor;

	beforeEach(() => {
		jest.clearAllMocks();
		sdkExecutor = new SdkExecutor('/tmp/test cli.jar');
		sdkExecutor._CLISettingsService = {
			isJavaVersionValid: jest.fn().mockReturnValue(true),
			getCustomVmOptions: jest.fn().mockReturnValue({
				'-Dfoo': 'bar baz',
				'-Dempty': '',
			}),
		};
	});

	it('should preserve spaces in CLI params by using argument arrays', () => {
		const args = sdkExecutor._convertParamsObjToString(
			{
				'-project': '"/Users/ali/My Project/src"',
				'-authid': 'my auth id',
			},
			['-validate']
		);
		expect(args).toEqual([
			'-project',
			'"/Users/ali/My Project/src"',
			'-authid',
			'my auth id',
			'-validate',
		]);
	});

	it('should launch java without shell and with separated args', () => {
		sdkExecutor._sdkPath = __filename;
		const executionContext = {
			getCommand: () => 'deploy',
			getParams: () => ({ '-project': '"/Users/ali/My Project/src"', '-authid': 'auth 1' }),
			getFlags: () => ['-validate'],
			isIntegrationMode: () => true,
		};

		sdkExecutor._launchJvmCommand(executionContext);

		expect(spawn).toHaveBeenCalledTimes(1);
		const [bin, args, options] = spawn.mock.calls[0];
		expect(bin).toBe('java');
		expect(options).toEqual({ shell: false });
		expect(args).toEqual(expect.arrayContaining([
			'-DintegrationMode',
			'--add-opens',
			'java.base/java.io=ALL-UNNAMED',
			'-jar',
			__filename,
			'deploy',
			'-project',
			'"/Users/ali/My Project/src"',
			'-authid',
			'auth 1',
			'-validate',
			'-Dfoo=bar baz',
			'-Dempty',
		]));
	});
});
