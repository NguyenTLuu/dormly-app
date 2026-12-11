import { DormlyInput, DormlySpacing } from '@/theme/theme';
import { LabeledButton } from '@/components/ui/ActionButton';
import AuthKeyboardLayout from '@/features/auth/components/AuthKeyboardLayout';
import LogoImage from '@/components/ui/LogoImage';
import { useLogin } from '@/features/auth/hooks/useLogin';
import { apiErrorBody } from '@/services/api/apiError';
import { Ionicons } from '@expo/vector-icons';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import { Checkbox } from 'expo-checkbox';
import { Link } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { toast } from 'sonner-native';

export default function Login() {
    const loginMutation = useLogin();
    const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

    const [isPasswordVisible, setIsPasswordVisible] = useState<boolean>(false);
    const [isRemembered, setIsRemembered] = useState<boolean>(false);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = () => {
        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail || !password) {
            toast.error('Error', {
                description: 'Please enter both email and password.',
            });

            return;
        }

        loginMutation.mutate(
            {
                email: normalizedEmail,
                password,
            },
            {
                onError: (error) => {
                    const errorMessage =
                        apiErrorBody(error)?.message ??
                        'Email or password is incorrect.';

                    toast.error('Login failed', {
                        description: errorMessage,
                    });
                },
            }
        );
    };
    return (
        <AuthKeyboardLayout>
            <View className="items-center flex-1 w-full pt-10 bg-[#F4FAFD]">
                <LogoImage />

                <Text className="font-bold text-4xl mb-3">Welcome back!</Text>

                <Text className="mb-6 px-10 text-center text-xs text-gray-500">
                    Sign in to continue using Dormly
                </Text>

                <View className="px-3 w-full">
                    {/* Account Input*/}
                    <View className="items-center flex-row bg-white border border-slate-200 mb-3 dormly-input-frame dormly-input-icon-row">
                        <FontAwesome
                            name="user-o"
                            size={DormlyInput.iconSize}
                            color="#888"
                        />
                        <TextInput
                            className="flex-1 dormly-input-text"
                            placeholder="Enter your ID or email address"
                            placeholderTextColor="#aaa"
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            autoCorrect={false}
                            spellCheck={false}
                            keyboardType="email-address"
                            returnKeyType="next"
                            submitBehavior="submit"
                            onSubmitEditing={() =>
                                passwordInputRef.current?.focus()
                            }
                            editable={!loginMutation.isPending}
                        />
                    </View>

                    {/* Password Input*/}
                    <View className="items-center flex-row bg-white border border-slate-200 dormly-input-frame dormly-input-icon-row">
                        <SimpleLineIcons
                            name="lock"
                            size={DormlyInput.iconSize}
                            color="#888"
                        />
                        <TextInput
                            ref={passwordInputRef}
                            className="flex-1 dormly-input-text"
                            placeholder="Enter your password"
                            placeholderTextColor="#aaa"
                            secureTextEntry={!isPasswordVisible}
                            value={password}
                            onChangeText={setPassword}
                            autoCapitalize="none"
                            returnKeyType="done"
                            submitBehavior="submit"
                            onSubmitEditing={handleLogin}
                            editable={!loginMutation.isPending}
                        />
                        <TouchableOpacity
                            onPress={() =>
                                setIsPasswordVisible(!isPasswordVisible)
                            }
                            className="p-1"
                        >
                            <Ionicons
                                name={
                                    isPasswordVisible
                                        ? 'eye-outline'
                                        : 'eye-off-outline'
                                }
                                size={DormlyInput.iconSize}
                                color="#888"
                            />
                        </TouchableOpacity>
                    </View>

                    {/* Remember/Forget */}
                    <View
                        className="items-center justify-between flex-row px-2 gap-2"
                        style={{ marginTop: DormlySpacing[8], marginBottom: DormlySpacing[16] }}
                    >
                        <View className="flex-row flex-1 items-center">
                            <Checkbox
                                value={isRemembered}
                                onValueChange={setIsRemembered}
                                color={isRemembered ? '#4a7fd4' : undefined}
                                style={{
                                    marginRight: 5,
                                    borderColor: '#aaa',
                                    transform: [{ scale: 0.85 }],
                                }}
                            />
                            <Text className="ml-1 shrink text-sm font-medium">
                                Remember me
                            </Text>
                        </View>
                        <Link href="/(auth)/forgot-pass" asChild>
                            <TouchableOpacity activeOpacity={0.4} className="shrink">
                                <Text className="text-right text-blue-500 text-sm font-medium">
                                    Forget your password?
                                </Text>
                            </TouchableOpacity>
                        </Link>
                    </View>

                    {/* Login button */}
                    <LabeledButton
                        size="form"
                        colorStyle="primary"
                        colorFamily="blue"
                        onPress={handleLogin}
                        disabled={loginMutation.isPending}
                        className="items-center justify-center"
                    >
                        {({ label: renderLabel }) => (
                            <>
                                {renderLabel({
                                    children: loginMutation.isPending
                                        ? 'Signing in...'
                                        : 'Login',
                                })}
                            </>
                        )}
                    </LabeledButton>

                    <View className="items-center mt-4">
                        <Text className="font-medium text-sm">
                            {"Don't have an account?"}
                        </Text>
                        <Link href="/(auth)/register" asChild>
                            <TouchableOpacity
                                activeOpacity={0.4}
                                className="mt-2"
                            >
                                <Text className="font-bold text-blue-500 text-base">
                                    Register student account
                                </Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                    {/* <View className="items-center justify-center flex-row gap-5 mt-5">
                        <TouchableOpacity
                            onPress={() => router.replace('/(user)/home')}
                            className="bg-blue-500 px-3 py-2 rounded-xl"
                        >
                            <Text className="text-white font-medium">
                                Student
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() =>
                                router.replace('/(admin)/dashboard')
                            }
                            className="bg-blue-500 px-3 py-2 rounded-xl"
                        >
                            <Text className="text-white font-medium">
                                Manager
                            </Text>
                        </TouchableOpacity>
                    </View> */}
                </View>
            </View>
        </AuthKeyboardLayout>
    );
}
