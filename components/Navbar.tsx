import Link from 'next/link';

const Navbar = () => {
    return (
        <nav className="bg-gray-800 text-white p-4">
            <div className="container mx-auto flex justify-between items-center">
                <h1 className="text-xl font-bold">AI Website</h1>
                <ul className="flex space-x-4">
                    <li>
                        <Link href="/">
                            <a className="hover:text-gray-400">Home</a>
                        </Link>
                    </li>
                    <li>
                        <Link href="/about">
                            <a className="hover:text-gray-400">About</a>
                        </Link>
                    </li>
                    <li>
                        <Link href="/services">
                            <a className="hover:text-gray-400">Services</a>
                        </Link>
                    </li>
                    <li>
                        <Link href="/contact">
                            <a className="hover:text-gray-400">Contact</a>
                        </Link>
                    </li>
                </ul>
            </div>
        </nav>
    );
};

export default Navbar;